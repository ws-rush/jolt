import { mergeTransitions, springs, } from './transition.js';
export const curveKeys = new Set([
    'type',
    'delay',
    'duration',
    'ease',
    'times',
    'stiffness',
    'damping',
    'mass',
    'bounce',
    'velocity',
    'acceleration',
    'restitution',
]);
/** The transition one target plays: its own merged over the main one, or the main one. */
export function timingFor(timing, target) {
    const own = timing.targets.get(target);
    if (own === undefined)
        return timing.main;
    const main = typeof timing.main === 'string' ? springs[timing.main] : timing.main;
    return mergeTransitions(main, typeof own === 'string' ? springs[own] : own);
}
const snappy = { main: 'snappy', targets: new Map() };
/** A transition that only names targets keeps the fallback for everything else. */
export function normalize(transition, targets, fallback = snappy) {
    if (transition === undefined)
        return fallback;
    if (typeof transition === 'string')
        return { main: curve(transition), targets: new Map() };
    if (!transition || typeof transition !== 'object')
        throw new TypeError(process.env.NODE_ENV !== 'production' ? 'Invalid state transition.' : joltErrorCode("JVBXPCQ"));
    const main = {};
    const own = new Map();
    for (const [key, value] of Object.entries(transition)) {
        if (targets.has(key)) {
            if (value !== undefined)
                own.set(key, curve(value));
        }
        else
            main[key] = value;
    }
    if (own.size && !Object.keys(main).length)
        return { main: fallback.main, targets: new Map([...fallback.targets, ...own]) };
    return { main: curve(main), targets: own };
}
function curve(transition) {
    if (typeof transition === 'string') {
        if (!['smooth', 'snappy', 'bouncy'].includes(transition))
            throw new TypeError(process.env.NODE_ENV !== 'production' ? 'Unknown state spring.' : joltErrorCode("JLZR8A5"));
        return transition;
    }
    if (!transition || typeof transition !== 'object')
        throw new TypeError(process.env.NODE_ENV !== 'production' ? 'Invalid state transition.' : joltErrorCode("JVBXPCQ"));
    for (const key of Object.keys(transition))
        if (!curveKeys.has(key))
            throw new TypeError(process.env.NODE_ENV !== 'production' ? `State transitions do not support "${key}".` : joltErrorCode("JFNR9SF"));
    if (transition.duration !== undefined &&
        (!Number.isFinite(transition.duration) || transition.duration < 0))
        throw new RangeError(process.env.NODE_ENV !== 'production' ? 'State transition duration must be finite and nonnegative.' : joltErrorCode("JHRE2ID"));
    if (transition.delay !== undefined &&
        (!Number.isFinite(transition.delay) || transition.delay < 0))
        throw new RangeError(process.env.NODE_ENV !== 'production' ? 'State transition delay must be finite and nonnegative.' : joltErrorCode("JXJNS7C"));
    return { ...transition };
}
import { errorCode as joltErrorCode } from './error-code.js'
//# sourceMappingURL=state-transition.js.map