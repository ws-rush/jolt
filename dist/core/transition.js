import { linear, resolveEasing } from './easing.js';
import { isDecorationProperty } from './decoration.js';
import { isColorProperty } from './color.js';
import { springPhysics } from './spring.js';
import { DEFAULT_ACCELERATION, DEFAULT_RESTITUTION } from './gravity.js';
export const springs = {
    smooth: { type: 'spring', duration: 500, bounce: 0 },
    snappy: { type: 'spring', duration: 400, bounce: 0.15 },
    bouncy: { type: 'spring', duration: 550, bounce: 0.4 },
};
/**
 * The spring React Native's `Animated.spring` plays for `friction` and `tension`,
 * converted with the same Origami formulas.
 *
 * ```ts
 * animate(card, { x: 100 }, origamiSpring({ friction: 7, tension: 40 }))
 * ```
 */
export function origamiSpring({ friction = 7, tension = 40, } = {}) {
    if (!Number.isFinite(friction) || !Number.isFinite(tension))
        throw new RangeError(process.env.NODE_ENV !== 'production' ? 'Origami friction and tension must be finite.' : joltErrorCode("JN4H7L3"));
    const stiffness = (tension - 30) * 3.62 + 194;
    const damping = (friction - 8) * 3 + 25;
    if (stiffness <= 0 || damping < 0)
        throw new RangeError(process.env.NODE_ENV !== 'production' ? `Origami tension ${tension} and friction ${friction} give no spring (stiffness ${stiffness}, damping ${damping}).` : joltErrorCode("JWVL0NR"));
    return { type: 'spring', stiffness, damping, mass: 1 };
}
const springKeys = ['stiffness', 'damping', 'mass', 'bounce', 'velocity'];
const curveKeys = [
    'type',
    'duration',
    'ease',
    'times',
    'easeTrack',
    'acceleration',
    'restitution',
    ...springKeys,
];
const timingKeys = ['delay', 'repeat', 'repeatType', 'repeatDelay'];
export const DEFAULT_DURATION = 300;
export function hasCurve(transition) {
    return curveKeys.some((key) => transition[key] !== undefined);
}
export function timingOf(transition) {
    const timing = {};
    for (const key of timingKeys) {
        if (transition[key] !== undefined)
            timing[key] = transition[key];
    }
    return timing;
}
const isSpring = (transition) => transition.type === 'spring' ||
    springKeys.some((key) => transition[key] !== undefined);
/** Curve keys a merged transition took from the main one rather than from its override. */
const inherited = new WeakMap();
/**
 * Timing merges key by key. Over a tween, a curve that stays a tween merges key by key too;
 * otherwise the curve is taken whole from whichever side has one.
 */
export function mergeTransitions(base, override) {
    if (!hasCurve(override)) {
        const merged = { ...base, ...timingOf(override) };
        const taken = inherited.get(base);
        if (taken)
            inherited.set(merged, taken);
        return merged;
    }
    if (!hasCurve(base) ||
        base.type === 'gravity' ||
        override.type === 'gravity' ||
        isSpring(base) ||
        isSpring(override))
        return { ...timingOf(base), ...override };
    const merged = { ...base, ...override };
    const own = override;
    inherited.set(merged, new Set(curveKeys.filter((key) => base[key] !== undefined && own[key] === undefined)));
    return merged;
}
/** Drops inherited `times` and per-segment easings that don't fit this property's keyframes. */
export function fitTransition(transition, keyframes) {
    const taken = inherited.get(transition);
    if (!taken)
        return transition;
    const tween = { ...transition };
    const segments = (ease) => ease !== undefined && isEasingList(ease) ? ease.length : undefined;
    if (taken.has('times') && tween.times && tween.times.length !== keyframes)
        delete tween.times;
    if (taken.has('ease') && (segments(tween.ease) ?? keyframes - 1) !== keyframes - 1)
        delete tween.ease;
    if (taken.has('easeTrack') && segments(tween.ease) !== undefined)
        delete tween.easeTrack;
    return tween;
}
export function resolveTransition(transition, property, keyframes) {
    const type = transition.type ??
        (springKeys.some((key) => transition[key] !== undefined)
            ? 'spring'
            : hasCurve(transition) ||
                property === 'opacity' ||
                isColorProperty(property) ||
                isDecorationProperty(property) ||
                keyframes > 2
                ? 'tween'
                : 'spring');
    const delay = transition.delay ?? 0;
    const repeat = transition.repeat ?? 0;
    if (delay < 0 || Number.isNaN(delay))
        throw new RangeError(process.env.NODE_ENV !== 'production' ? `Invalid delay: ${delay}.` : joltErrorCode("J68J365"));
    if (repeat < 0 || Number.isNaN(repeat))
        throw new RangeError(process.env.NODE_ENV !== 'production' ? `Invalid repeat: ${repeat}.` : joltErrorCode("JGEIH2L"));
    const repeatDelay = transition.repeatDelay ?? 0;
    const [shortest, longest] = typeof repeatDelay === 'number' ? [repeatDelay, repeatDelay] : repeatDelay;
    if ((typeof repeatDelay !== 'number' &&
        (!Array.isArray(repeatDelay) || repeatDelay.length !== 2)) ||
        !Number.isFinite(shortest) ||
        !Number.isFinite(longest) ||
        shortest < 0 ||
        shortest > longest)
        throw new RangeError(process.env.NODE_ENV !== 'production' ? `Invalid repeat delay: ${JSON.stringify(repeatDelay)}.` : joltErrorCode("JQ5RUXA"));
    const timing = {
        delay,
        repeat,
        reverse: transition.repeatType === 'reverse',
        ...(longest > 0 && repeat > 0 && { repeatDelay }),
        ...(longest > shortest && repeat > 0 && { seed: Math.random() }),
    };
    if (type === 'gravity') {
        if (property !== 'x' && property !== 'y')
            throw new TypeError(process.env.NODE_ENV !== 'production' ? 'Gravity applies to x, y or a numeric motion value.' : joltErrorCode("J5U24ZX"));
        if (keyframes !== 2)
            throw new TypeError(process.env.NODE_ENV !== 'production' ? 'Gravity needs a start and one fixed landing position.' : joltErrorCode("JEI51O4"));
        const gravity = transition;
        const acceleration = gravity.acceleration ?? DEFAULT_ACCELERATION;
        const restitution = gravity.restitution ?? DEFAULT_RESTITUTION;
        if (!Number.isFinite(acceleration) || acceleration <= 0)
            throw new RangeError(process.env.NODE_ENV !== 'production' ? 'Gravity acceleration must be finite and positive.' : joltErrorCode("JK5PD2E"));
        if (!Number.isFinite(restitution) || restitution < 0 || restitution >= 1)
            throw new RangeError(process.env.NODE_ENV !== 'production' ? 'Gravity restitution must be at least 0 and less than 1.' : joltErrorCode("JLSABWV"));
        if (gravity.velocity !== undefined && !Number.isFinite(gravity.velocity))
            throw new RangeError(process.env.NODE_ENV !== 'production' ? 'Gravity velocity must be finite.' : joltErrorCode("J2W525L"));
        for (const key of [
            'duration',
            'ease',
            'times',
            'easeTrack',
            'stiffness',
            'damping',
            'mass',
            'bounce',
        ])
            if (transition[key] !== undefined)
                throw new TypeError(process.env.NODE_ENV !== 'production' ? `Gravity does not accept "${key}"; timing comes from its physics.` : joltErrorCode("JKECDIW"));
        return {
            ...timing,
            curve: { type, acceleration, restitution, velocity: gravity.velocity },
        };
    }
    if (type === 'spring') {
        if (transition.easeTrack)
            throw new TypeError(process.env.NODE_ENV !== 'production' ? 'easeTrack applies to tweens, not springs.' : joltErrorCode("J75C53M"));
        if (keyframes > 2) {
            throw new Error(process.env.NODE_ENV !== 'production' ? `A spring goes from one value to another, but "${property}" has ${keyframes} keyframes. Use a tween for keyframes.` : joltErrorCode("J6CRI7D"));
        }
        const spring = transition;
        return {
            ...timing,
            curve: { type, physics: springPhysics(spring), velocity: spring.velocity },
        };
    }
    const tween = transition;
    const duration = tween.duration ?? DEFAULT_DURATION;
    if (duration < 0 ||
        Number.isNaN(duration) ||
        ((isColorProperty(property) || isDecorationProperty(property)) &&
            !Number.isFinite(duration))) {
        throw new RangeError(process.env.NODE_ENV !== 'production' ? `Invalid duration: ${duration}.` : joltErrorCode("JU8ILDA"));
    }
    const segments = keyframes - 1;
    const ease = tween.ease ?? 'easeOut';
    if (tween.easeTrack && isEasingList(ease))
        throw new TypeError(process.env.NODE_ENV !== 'production' ? 'easeTrack runs one easing over the whole track; pass a single ease.' : joltErrorCode("JHJMW5X"));
    const eases = isEasingList(ease) ? ease : Array.from({ length: segments }, () => ease);
    if (eases.length !== segments) {
        throw new Error(process.env.NODE_ENV !== 'production' ? `"${property}" has ${segments} segments between keyframes but ${eases.length} easings.` : joltErrorCode("J3B1K3X"));
    }
    const times = tween.times;
    if (times) {
        const valid = times.length === keyframes &&
            times[0] === 0 &&
            times.at(-1) === 1 &&
            times.every((time, i) => i === 0 || time >= times[i - 1]);
        if (!valid) {
            throw new Error(process.env.NODE_ENV !== 'production' ? `"times" needs one value per keyframe (${keyframes}), going from 0 to 1 without going back.` : joltErrorCode("J646HD8"));
        }
    }
    if (tween.easeTrack) {
        const track = resolveEasing(ease);
        return {
            ...timing,
            curve: { type, duration, ease: eases.map(() => linear), times, track },
        };
    }
    return {
        ...timing,
        curve: { type, duration, ease: eases.map(resolveEasing), times },
    };
}
function isEasingList(ease) {
    return Array.isArray(ease) && ease.length > 0 && typeof ease[0] !== 'number';
}
import { errorCode as joltErrorCode } from './error-code.js'
//# sourceMappingURL=transition.js.map