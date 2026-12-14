import { isDecorationProperty } from './core/decoration.js';
import { decorations, extensions, needsEngine } from './extensions.js';
import { playbackGroup } from './playback-group.js';
import { View } from '@nativescript/core';
import { isColorProperty, parseColor, validateColorTarget, } from './color.js';
import { DEFAULT_FRICTION, solveDecay } from './decay.js';
import { staggerDelay } from './core/stagger.js';
import { arrivalOf, setArrival, stopLayer, stopView, ViewAnimation, } from './engine.js';
import { getPreset } from './presets.js';
import { valueHooks } from './value-hooks.js';
import { resolveHaptic } from './core/haptic.js';
import { layerable } from './mixes.js';
import { isProperty, precision } from './properties.js';
import { hasCurve, fitTransition, mergeTransitions, resolveTransition, springs, } from './transition.js';
export function animate(target, animation, options) {
    const values = valueHooks.current;
    if (values?.is(target))
        return values.animate(target, animation, options);
    return prepareAnimation(target, animation, options)();
}
/** Validate and snapshot a complete animation before changing any view ownership. */
export function prepareAnimation(target, animation, options) {
    const { keyframes, base, overrides, stagger, relative, haptic, path, layer } = prepare(animation, options);
    const feedback = resolveHaptic(haptic);
    if (!isList(target)) {
        const view = toView(target);
        for (const property of Object.keys(keyframes))
            if (isColorProperty(property))
                validateColorTarget(view, property);
            else if (isDecorationProperty(property))
                decorations(property).validateTarget(view, property);
        const plans = plan(keyframes, base, overrides, 0, relative, path, layer);
        return () => {
            if (layer === undefined)
                valueHooks.current?.detach(view, plans.map(({ property }) => property));
            return new ViewAnimation(view, plans, feedback);
        };
    }
    const views = target.map(toView);
    for (const view of views)
        for (const property of Object.keys(keyframes))
            if (isColorProperty(property))
                validateColorTarget(view, property);
            else if (isDecorationProperty(property))
                decorations(property).validateTarget(view, property);
    const seed = Math.random();
    const plans = views.map((_, index) => plan(keyframes, base, overrides, staggerDelay(stagger, index, views.length), relative, path, layer, seed));
    return () => playbackGroup(views.map((view, index) => {
        if (layer === undefined)
            valueHooks.current?.detach(view, plans[index].map(({ property }) => property));
        return new ViewAnimation(view, plans[index], feedback, true);
    }));
}
/** Starts at the current translation and slows down from a velocity in DIPs per second. */
export function decay(target, velocity, options = {}) {
    const friction = options.friction ?? DEFAULT_FRICTION;
    if (!Number.isFinite(friction) || friction <= 0 || friction >= 1) {
        throw new RangeError(process.env.NODE_ENV !== 'production' ? 'Decay friction must be between 0 and 1 exclusively.' : joltErrorCode("JAT5PFS"));
    }
    const stops = (values) => {
        if (values === undefined)
            return undefined;
        if (!Array.isArray(values) ||
            values.length === 0 ||
            ![...values].every(Number.isFinite)) {
            throw new RangeError(process.env.NODE_ENV !== 'production' ? 'Decay snap needs a nonempty array of finite positions.' : joltErrorCode("J83FA7W"));
        }
        return [...values];
    };
    const snap = options.snap;
    if (snap !== undefined &&
        !Array.isArray(snap) &&
        (snap === null ||
            typeof snap !== 'object' ||
            Object.keys(snap).some((key) => key !== 'x' && key !== 'y'))) {
        throw new TypeError(process.env.NODE_ENV !== 'production' ? 'Decay snap must be an array or an object with x and y stops.' : joltErrorCode("J6VAZYJ"));
    }
    const shared = Array.isArray(snap);
    const perAxis = snap;
    const snapped = shared ? stops(snap) : undefined;
    const snapX = shared ? snapped : stops(perAxis?.x);
    const snapY = shared ? snapped : stops(perAxis?.y);
    const plans = Object.entries(velocity).flatMap(([property, value]) => {
        if (property !== 'x' && property !== 'y') {
            throw new Error(process.env.NODE_ENV !== 'production' ? `Can't decay "${property}". Use x or y.` : joltErrorCode("JWUTLYF"));
        }
        if (value === undefined)
            return [];
        if (!Number.isFinite(value)) {
            throw new RangeError(process.env.NODE_ENV !== 'production' ? `Invalid decay velocity for "${property}".` : joltErrorCode("JQ49U42"));
        }
        // Validate every axis before handing any plans to the engine.
        solveDecay(0, value, friction, precision[property]);
        return [
            {
                property,
                keyframes: [null, null],
                transition: {
                    curve: {
                        type: 'decay',
                        friction,
                        velocity: value,
                        snap: property === 'x' ? snapX : snapY,
                    },
                    delay: 0,
                    repeat: 0,
                    reverse: false,
                },
            },
        ];
    });
    const views = toViews(target);
    if (plans.length === 0)
        return playbackGroup([]);
    return playbackGroup(views.map((view) => new ViewAnimation(view, plans, undefined, true)));
}
export function stop(target, properties, options) {
    const values = valueHooks.current;
    if (values?.is(target))
        return values.stop(target, properties?.layer);
    if (properties && !Array.isArray(properties))
        throw new TypeError(process.env.NODE_ENV !== 'production' ? 'View properties must be an array.' : joltErrorCode("J41AV8F"));
    const expanded = properties?.flatMap((property) => property === 'scale' ? ['scaleX', 'scaleY'] : [property]);
    for (const view of toViews(target))
        if (options?.layer !== undefined)
            stopLayer(view, options.layer, expanded);
        else
            stopView(view, expanded);
}
export function set(target, values) {
    const hooks = valueHooks.current;
    if (hooks?.is(target))
        return hooks.set(target, values);
    if (values === null || typeof values !== 'object' || Array.isArray(values))
        throw new TypeError(process.env.NODE_ENV !== 'production' ? 'set() takes an object of values.' : joltErrorCode("JV7RHNJ"));
    const keyframes = {};
    for (const [key, value] of Object.entries(values)) {
        if (value === undefined)
            continue;
        if (key !== 'scale' && !isProperty(key))
            throw new Error(process.env.NODE_ENV !== 'production' ? `Can't set "${key}".` : joltErrorCode("JNDXBY6"));
        if (value === null || Array.isArray(value))
            throw new TypeError(process.env.NODE_ENV !== 'production' ? `set() takes one value per property, got ${String(value)} for "${key}".` : joltErrorCode("JSBUSCI"));
        keyframes[key] = [value, value];
    }
    animate(target, keyframes, { duration: 0 });
}
/** Plays several animations as one: finished once they all are, and stopped together. */
export function group(animations) {
    const finished = Promise.all(animations.map((animation) => animation.finished)).then((results) => results.every(Boolean));
    const animation = {
        finished,
        stop: () => animations.forEach((animation) => animation.stop()),
        then: (onfulfilled, onrejected) => finished.then(onfulfilled, onrejected),
    };
    setArrival(animation, Promise.all(animations.map(arrivalOf)));
    return animation;
}
export function toView(target) {
    const view = unwrap(target);
    if (view instanceof View)
        return view;
    throw new TypeError(process.env.NODE_ENV !== 'production' ? `Expected a NativeScript view, got ${describe(target)}.` : joltErrorCode("J460NWD"));
}
function unwrap(target, nested = false) {
    if (target instanceof View || target === null || typeof target !== 'object')
        return target;
    const holder = target;
    if (!nested && '$el' in holder)
        return unwrap(holder.$el, true);
    return holder.nativeView ?? holder.nativeElement;
}
function describe(target) {
    if (target === null || typeof target !== 'object')
        return typeof target === 'function' ? 'a function' : String(target);
    if (Array.isArray(target))
        return 'an array';
    if ('$el' in target)
        return 'a component instance without a root view';
    const name = Object.getPrototypeOf(target)?.constructor?.name;
    return name && name !== 'Object' ? `a ${name}` : 'an object without a view';
}
export function toViews(target) {
    return isList(target) ? target.map(toView) : [toView(target)];
}
function isList(target) {
    return Array.isArray(target);
}
function prepare(animation, options) {
    const prepared = resolveAnimation(animation, options);
    const { keyframes } = prepared;
    if (prepared.layer !== undefined && !extensions.mix)
        needsEngine('A layer');
    if (resolveHaptic(prepared.haptic) && !extensions.haptics)
        needsEngine('Haptic feedback');
    return {
        ...prepared,
        path: keyframes?.path === undefined && keyframes?.orient === undefined
            ? undefined
            : (extensions.path ?? needsEngine('A motion path'))(keyframes, prepared.base, prepared.overrides),
    };
}
function resolveAnimation(animation, options) {
    const user = normalize(options);
    if (typeof animation !== 'string')
        return { keyframes: animation, ...user };
    const preset = getPreset(animation);
    const own = normalize(preset.transition);
    return {
        keyframes: preset.keyframes,
        base: mergeTransitions(own.base, user.base),
        overrides: hasCurve(user.base)
            ? user.overrides
            : { ...own.overrides, ...user.overrides },
        stagger: user.stagger ?? own.stagger,
        relative: user.relative ?? own.relative,
        haptic: user.haptic ?? own.haptic,
        layer: user.layer,
    };
}
function normalize(options) {
    if (options === undefined)
        return {
            base: {},
            overrides: {},
            stagger: undefined,
            relative: undefined,
            haptic: undefined,
        };
    if (typeof options === 'string')
        return {
            base: spring(options),
            overrides: {},
            stagger: undefined,
            relative: undefined,
            haptic: undefined,
        };
    const base = {};
    const overrides = {};
    let stagger;
    let relative;
    let haptic;
    let layer;
    for (const [key, value] of Object.entries(options)) {
        if (value === undefined)
            continue;
        if (key === 'layer') {
            if (typeof value !== 'string' || !value)
                throw new TypeError(process.env.NODE_ENV !== 'production' ? 'A layer is named by a nonempty string.' : joltErrorCode("J0KR9JP"));
            layer = value;
        }
        else if (key === 'stagger')
            stagger = value;
        else if (key === 'relative')
            relative = value;
        else if (key === 'haptic')
            haptic = value;
        else if (key === 'path' || key === 'scale' || isProperty(key)) {
            overrides[key] = typeof value === 'string' ? spring(value) : value;
        }
        else
            base[key] = value;
    }
    return { base, overrides, stagger, relative, haptic, layer };
}
function plan(keyframes, base, overrides, offset, relative = false, path, layer, seed = Math.random()) {
    if (layer !== undefined && path)
        throw new Error(process.env.NODE_ENV !== 'production' ? "A path owns x and y; it can't play on a layer." : joltErrorCode("JOGCC5Y"));
    return expandKeyframes(keyframes, path).map(([property, frames]) => {
        if (layer !== undefined && !layerable(property))
            throw new Error(process.env.NODE_ENV !== 'production' ? `Layers apply to x, y, scale, rotation and opacity; "${property}" has a single owner.` : joltErrorCode("JSWJ6L0"));
        if (path?.properties.includes(property)) {
            if (!Number.isFinite(path.transition.delay + offset) ||
                path.transition.delay + offset < 0)
                throw new RangeError(process.env.NODE_ENV !== 'production' ? 'Path delays, including stagger, must be finite and nonnegative.' : joltErrorCode("J0ATLN0"));
            return {
                property,
                keyframes: frames,
                transition: { ...path.transition, delay: path.transition.delay + offset },
                relative,
                path,
            };
        }
        const override = overrides[property] ?? (property.startsWith('scale') ? overrides.scale : undefined);
        const transition = resolveTransition(fitTransition(override ? mergeTransitions(base, override) : base, frames.length), property, frames.length);
        transition.delay += offset;
        if (transition.seed !== undefined)
            transition.seed = seed;
        return { property, keyframes: frames, transition, relative, layer };
    });
}
/** Each property the animation touches, with the value it starts from when it sets one. */
export function startingValues(animation, options) {
    const { keyframes, relative, path, layer } = prepare(animation, options);
    if (!keyframes)
        throw new Error(process.env.NODE_ENV !== 'production' ? `Unknown preset "${animation}".` : joltErrorCode("JF1T6Y4"));
    if (layer !== undefined)
        return new Map(expandKeyframes(keyframes, path).map(([property]) => [property, null]));
    return new Map(expandKeyframes(keyframes, path).map(([property, [first]]) => [
        property,
        relative && !isColorProperty(property) ? null : first,
    ]));
}
/** Each property the animation touches, with the value it leaves behind when that is known up front. */
export function endingValues(animation, options) {
    const { keyframes, base, overrides, relative, path } = prepare(animation, options);
    return new Map(plan(keyframes, base, overrides, 0, relative, path).map(({ property, keyframes: frames, transition, path: owned }) => {
        const finite = Number.isFinite(transition.repeat);
        const backwards = transition.reverse && finite && transition.repeat % 2 === 1;
        const unknown = owned !== undefined || (relative && !isColorProperty(property));
        const frame = !finite || backwards ? frames[0] : frames.at(-1);
        return [property, unknown ? null : frame];
    }));
}
export function expandKeyframes(keyframes, path) {
    const expanded = [];
    for (const [key, value] of Object.entries(keyframes)) {
        if (value === undefined || key === 'path' || key === 'orient')
            continue;
        if (key !== 'scale' && !isProperty(key))
            throw new Error(process.env.NODE_ENV !== 'production' ? `Can't animate "${key}".` : joltErrorCode("JGJTTEJ"));
        const properties = key === 'scale' ? ['scaleX', 'scaleY'] : [key];
        for (const property of properties) {
            if (key === 'scale' && keyframes[property] !== undefined)
                continue;
            expanded.push([
                property,
                toKeyframes(property, value),
            ]);
        }
    }
    for (const [property, value] of path?.starts ?? [])
        expanded.push([property, [value, value]]);
    return expanded;
}
function toKeyframes(property, value) {
    if (isColorProperty(property)) {
        const frames = Array.isArray(value) ? [...value] : [null, value];
        if (!frames.length)
            throw new TypeError(process.env.NODE_ENV !== 'production' ? `Empty color keyframes for "${property}".` : joltErrorCode("J5QECXT"));
        if (frames.length === 1)
            frames.unshift(null);
        return frames.map((frame) => (frame === null ? null : parseColor(frame)));
    }
    if (typeof value !== 'number' && !Array.isArray(value))
        throw new TypeError(process.env.NODE_ENV !== 'production' ? `Invalid numeric keyframes for "${property}".` : joltErrorCode("JVPDIRZ"));
    const frames = typeof value === 'number' ? [null, value] : [...value];
    if (frames.length === 1)
        frames.unshift(null);
    if (frames.length === 0 ||
        frames.some((frame) => frame !== null && !Number.isFinite(frame))) {
        throw new Error(process.env.NODE_ENV !== 'production' ? `Invalid keyframes for "${property}": ${JSON.stringify(value)}.` : joltErrorCode("JFFLRVE"));
    }
    if (isDecorationProperty(property))
        decorations(property).validateFrames(property, frames);
    return frames;
}
function spring(name) {
    const transition = springs[name];
    if (!transition)
        throw new Error(process.env.NODE_ENV !== 'production' ? `Unknown spring "${name}".` : joltErrorCode("J2I45DQ"));
    return transition;
}
import { errorCode as joltErrorCode } from './core/error-code.js'
//# sourceMappingURL=animate.js.map