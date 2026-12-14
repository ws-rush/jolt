import { presets } from '../core/presets.js';
import { compile } from '../web/interpreter/compile.js';
import { createPlayer, isTransform } from '../web/interpreter/player.js';
import { simplifyLinear } from './linear.js';
const builtins = new Map(Object.entries(presets));
/** A document just real enough for the core player: it records `element.animate()`. */
function recorder() {
    const recorded = [];
    const style = new Map();
    const element = {
        isConnected: true,
        style: {
            getPropertyValue: (name) => style.get(name) ?? '',
            setProperty: (name, value) => style.set(name, value),
        },
        animate(keyframes, options) {
            const entry = { keyframes, options, cancelled: false };
            recorded.push(entry);
            return {
                startTime: 0,
                finished: new Promise(() => { }),
                cancel() {
                    entry.cancelled = true;
                },
            };
        },
    };
    const view = {
        performance: { now: () => 0 },
        getComputedStyle: () => ({ transform: 'none', getPropertyValue: () => '' }),
    };
    return {
        element,
        document: { defaultView: view },
        recorded,
        style,
    };
}
/** The motion description the Web core plays for these `animate()` arguments. */
export function describeWebMotion(animation, options, custom) {
    const motion = compile(animation, options, custom ? new Map([...builtins, ...custom]) : builtins);
    for (const [property, value] of Object.entries(motion.keyframes)) {
        const frames = Array.isArray(value) ? [...value] : [null, value];
        if (frames.length < 2)
            frames.unshift(null);
        const known = frames.every((frame) => frame !== null && typeof frame !== 'object');
        if (!isTransform(property) && (!known || motion.relative))
            throw new TypeError(`"${property}" starts from the element's current value, which is only known at runtime.`);
    }
    return motion;
}
const identity = /^translate\(0px, 0px\) rotate\(0deg\)( rotateY\(0deg\) rotateX\(0deg\))? scale\(1, 1\)$/;
/** Effects the core creates for one element that starts this motion from rest. */
export function captureEffects(motion, reduced = false, timing) {
    const { element, document, recorded, style } = recorder();
    const player = createPlayer(document);
    const { stagger: _, ...single } = motion;
    // Under reduced motion a transform that waits holds its first frame until it jumps, so
    // every effect starts a millisecond late to be recorded rather than written at once.
    const lead = reduced ? 1 : 0;
    const run = player.play([element], single, { reduced, delay: lead }, () => { });
    if (timing)
        timing.arrival = Math.max(0, run.arrival - lead);
    const effects = recorded.map(({ keyframes, options }) => {
        const group = Object.keys(keyframes[0]).find((key) => key !== 'offset' && key !== 'easing');
        return {
            group,
            keyframes: keyframes.map((frame) => ({
                value: String(frame[group]),
                offset: frame.offset,
                easing: simplifyLinear(frame.easing ?? 'linear'),
            })),
            delay: Math.max(0, (options.delay ?? 0) - lead),
            duration: options.duration,
            iterations: options.iterations ?? 1,
            direction: options.direction ?? 'normal',
        };
    });
    // Motion that ends at once is written inline; CSS holds it with an empty effect.
    for (const [name, value] of style) {
        const group = name.replace(/-([a-z])/g, (_, letter) => letter.toUpperCase());
        if (effects.some((effect) => effect.group === group))
            continue;
        if (group === 'transform' && identity.test(value))
            continue;
        const frame = { value, offset: 0, easing: 'linear' };
        effects.push({
            group,
            keyframes: [frame, { ...frame, offset: 1 }],
            delay: 0,
            duration: 0,
            iterations: 1,
            direction: 'normal',
        });
    }
    player.release(element);
    for (const effect of effects)
        if (!Number.isFinite(effect.duration))
            throw new TypeError('An endless spring has no CSS equivalent.');
    return effects;
}
export function planWebMotion(animation, options, extra = {}) {
    const motion = describeWebMotion(animation, options, extra.presets);
    const normal = { arrival: 0 };
    const reduced = { arrival: 0 };
    const plan = {
        effects: captureEffects(motion, false, normal),
        reduced: captureEffects(motion, true, reduced),
    };
    if (extra.arrival)
        plan.arrival = [normal.arrival, reduced.arrival];
    const stagger = motion.stagger;
    if (stagger !== undefined)
        plan.stagger =
            typeof stagger === 'number'
                ? { each: stagger, from: 'first' }
                : { each: stagger.each, from: stagger.from ?? 'first' };
    return plan;
}
const cssName = (property) => property.replace(/[A-Z]/g, (letter) => '-' + letter.toLowerCase());
const ms = (value) => `${+value.toFixed(3)}ms`;
const percent = (offset) => `${+(offset * 100).toFixed(4)}%`;
/** FNV-1a over the text, in base 36: stable names for identical motion. */
export function hash(text) {
    let value = 0x811c9dc5;
    for (let i = 0; i < text.length; i++) {
        value ^= text.charCodeAt(i);
        value = Math.imul(value, 0x01000193) >>> 0;
    }
    return value.toString(36).padStart(7, '0');
}
function keyframesRule(name, effect) {
    const property = cssName(effect.group);
    const frames = effect.keyframes.map((frame, index) => {
        const easing = index < effect.keyframes.length - 1 && frame.easing !== 'linear'
            ? `;animation-timing-function:${frame.easing}`
            : '';
        return `${percent(frame.offset)}{${property}:${frame.value}${easing}}`;
    });
    return `@keyframes ${name}{${frames.join('')}}`;
}
/** The keyframe an effect leaves on screen once it is over. */
function finalValue(effect) {
    const backwards = effect.direction === 'alternate' && effect.iterations % 2 === 0;
    return (backwards ? effect.keyframes[0] : effect.keyframes.at(-1)).value;
}
function staggerDelay(stagger) {
    if (!stagger || !stagger.each)
        return '';
    const i = 'var(--i, 0)';
    const n = 'var(--n, 1)';
    const steps = stagger.from === 'first'
        ? i
        : stagger.from === 'last'
            ? `(${n} - 1 - ${i})`
            : stagger.from === 'center'
                ? `max(${i} - (${n} - 1) / 2, (${n} - 1) / 2 - ${i})`
                : `max(${i} - ${stagger.from}, ${stagger.from} - ${i})`;
    return ` + ${steps} * ${ms(stagger.each)}`;
}
function animationList(names, effects, stagger, released) {
    const extra = staggerDelay(stagger);
    const animations = effects.map((effect, index) => {
        const delay = extra ? `calc(${ms(effect.delay)}${extra})` : ms(effect.delay);
        const fill = released.has(effect.group) ? 'backwards' : 'both';
        const iterations = Number.isFinite(effect.iterations) ? effect.iterations : 'infinite';
        return `${names[index]} ${ms(effect.duration)} linear ${delay} ${iterations} ${effect.direction} ${fill}`;
    });
    const composition = effects.map((effect) => effect.group === 'transform' ? 'add' : 'replace');
    return `animation:${animations.join(',')};animation-composition:${composition.join(',')}`;
}
/**
 * Like the core, which leaves its final values inline, an effect holds its last frame.
 * A property that hover or press also changes is released instead: the rule declares
 * the final value, so the state's transition can take the property over.
 */
function resting(effects, released) {
    return effects
        .filter((effect) => released.has(effect.group) && Number.isFinite(effect.iterations))
        .map((effect) => `;${cssName(effect.group)}:${finalValue(effect)}`)
        .join('');
}
/**
 * An entrance: CSS that plays the motion as soon as the element is rendered. `release`
 * names properties that hover or press feedback on the same element also animates.
 */
export function entranceCss(plan, release = []) {
    const released = new Set(release);
    const className = `j${hash(JSON.stringify([plan, [...released].sort()]))}`;
    const names = plan.effects.map((_, index) => `${className}-${index}`);
    const reducedNames = plan.reduced.map((_, index) => `${className}-r${index}`);
    const css = [
        ...plan.effects.map((effect, index) => keyframesRule(names[index], effect)),
        ...plan.reduced.map((effect, index) => keyframesRule(reducedNames[index], effect)),
        `.${className}{${animationList(names, plan.effects, plan.stagger, released)}${resting(plan.effects, released)}}`,
        `@media (prefers-reduced-motion:reduce){.${className}{${animationList(reducedNames, plan.reduced, plan.stagger, released)}}}`,
    ];
    return { className, css: css.join('\n') };
}
/** One play of every effect on a shared range, for timelines that are not time. */
function retime(effects) {
    const total = Math.max(...effects.map((effect) => effect.delay + effect.duration), 1);
    return effects.map((effect) => {
        if (effect.iterations !== 1)
            throw new TypeError('A repeating motion has no in-view equivalent.');
        const start = effect.delay / total, span = effect.duration / total;
        const keyframes = effect.keyframes.map((frame) => ({
            ...frame,
            offset: start + frame.offset * span,
        }));
        if (start > 0)
            keyframes.unshift({ ...keyframes[0], offset: 0, easing: 'linear' });
        if (start + span < 1)
            keyframes.push({ ...keyframes.at(-1), offset: 1, easing: 'linear' });
        return { ...effect, keyframes, delay: 0, duration: 1 };
    });
}
export const defaultViewRange = 'entry 0% cover 30%';
/**
 * An in-view entrance: the motion follows the element across the viewport with
 * `animation-timeline: view()`. Browsers without view timelines skip the rule.
 */
export function inViewCss(plan, range = defaultViewRange, release = []) {
    const released = new Set(release);
    const className = `jv${hash(JSON.stringify([plan, range, [...released].sort()]))}`;
    const effects = retime(plan.effects), reduced = retime(plan.reduced);
    const names = effects.map((_, index) => `${className}-${index}`);
    const reducedNames = reduced.map((_, index) => `${className}-r${index}`);
    const list = (names, effects) => `${animationList(names, effects, undefined, released)};animation-timeline:view();animation-range:${range}`;
    const css = [
        ...effects.map((effect, index) => keyframesRule(names[index], effect)),
        ...reduced.map((effect, index) => keyframesRule(reducedNames[index], effect)),
        `@supports (animation-timeline:view()){.${className}{${list(names, effects)}${resting(effects, released)}}`,
        `@media (prefers-reduced-motion:reduce){.${className}{${list(reducedNames, reduced)}}}}`,
    ];
    return { className, css: css.join('\n') };
}
const neutral = (property) => property === 'opacity' || property.startsWith('scale') ? 1 : 0;
/** CSS transitions to a pressed or hovered state, one per individual CSS property. */
function stateDeclarations(state) {
    const { values, transition = 'snappy' } = state;
    const motion = describeWebMotion(Object.fromEntries(Object.entries(values).map(([property, value]) => {
        if (typeof value !== 'number' && typeof value !== 'string')
            throw new TypeError(`A ${property} state is one value.`);
        return [property, [typeof value === 'number' ? neutral(property) : value, value]];
    })), transition);
    const timing = (property) => {
        const effects = captureEffects({
            ...motion,
            keyframes: { [property]: motion.keyframes[property] },
        });
        const effect = effects[0];
        const easing = effect.keyframes[0].easing;
        return { duration: effect.duration, delay: effect.delay, easing };
    };
    const frame = (property) => motion.keyframes[property][1];
    const entries = [];
    const transitionOf = (property, ...sources) => {
        const longest = sources
            .map(timing)
            .reduce((a, b) => (b.duration + b.delay > a.duration + a.delay ? b : a));
        return `${property} ${ms(longest.duration)} ${longest.easing} ${ms(longest.delay)}`;
    };
    const keys = Object.keys(motion.keyframes);
    const has = (property) => keys.includes(property);
    if (has('x') || has('y')) {
        const moved = ['x', 'y'].filter(has);
        entries.push({
            property: 'translate',
            value: `${has('x') ? frame('x') : 0}px ${has('y') ? frame('y') : 0}px`,
            transition: transitionOf('translate', ...moved),
            transform: true,
        });
    }
    if (has('scaleX') || has('scaleY')) {
        const scaled = ['scaleX', 'scaleY'].filter(has);
        entries.push({
            property: 'scale',
            value: `${has('scaleX') ? frame('scaleX') : 1} ${has('scaleY') ? frame('scaleY') : 1}`,
            transition: transitionOf('scale', ...scaled),
            transform: true,
        });
    }
    const turns = ['rotate', 'rotateX', 'rotateY'].filter(has);
    if (turns.length > 1)
        throw new TypeError('A state turns around one axis.');
    if (turns.length) {
        const axis = turns[0] === 'rotateX' ? 'x ' : turns[0] === 'rotateY' ? 'y ' : '';
        entries.push({
            property: 'rotate',
            value: `${axis}${frame(turns[0])}deg`,
            transition: transitionOf('rotate', turns[0]),
            transform: true,
        });
    }
    for (const property of keys) {
        if (isTransform(property))
            continue;
        const value = frame(property);
        const unit = typeof value === 'number' && property !== 'opacity' ? 'px' : '';
        entries.push({
            property: cssName(property),
            value: `${value}${unit}`,
            transition: transitionOf(cssName(property), property),
            transform: false,
        });
    }
    return entries;
}
/** The core's effect groups that hover or press values change outside of transforms. */
export function stateGroups(state) {
    if (!state)
        return [];
    return Object.keys(describeWebMotion(Object.fromEntries(Object.keys(state.values).map((key) => [key, [0, 0]]))).keyframes).filter((property) => !isTransform(property));
}
/**
 * Hover and press feedback. The element returns to rest with the transition of the
 * state it leaves; under reduced motion, transforms change at once.
 */
export function interactionCss(hover, press) {
    const className = `ji${hash(JSON.stringify([hover, press]))}`;
    const hovered = hover ? stateDeclarations(hover) : [];
    const pressed = press ? stateDeclarations(press) : [];
    const declarations = (entries) => entries.map((entry) => `${entry.property}:${entry.value}`).join(';');
    const transitions = (entries, reduced = false) => {
        const kept = entries.filter((entry) => !reduced || !entry.transform);
        return `transition:${kept.length ? kept.map((entry) => entry.transition).join(',') : 'none'}`;
    };
    const resting = [
        ...hovered,
        ...pressed.filter((entry) => hovered.every((other) => other.property !== entry.property)),
    ];
    const base = `.${className}`;
    const hoverSelector = `${base}:hover`;
    const pressSelector = `${base}${base}:active`;
    const css = [`${base}{${transitions(resting)}}`];
    if (hovered.length)
        css.push(`@media (hover:hover){${hoverSelector}{${transitions(hovered)};${declarations(hovered)}}}`);
    if (pressed.length)
        css.push(`${pressSelector}{${transitions(pressed)};${declarations(pressed)}}`);
    const selectors = [
        base,
        hovered.length && hoverSelector,
        pressed.length && pressSelector,
    ]
        .filter(Boolean)
        .join(',');
    css.push(`@media (prefers-reduced-motion:reduce){${selectors}{${transitions(resting, true)}}}`);
    return { className, css: css.join('\n') };
}
//# sourceMappingURL=web.js.map