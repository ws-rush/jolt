import { createTrack, instantTrack, } from '../core/track.js';
import { resolveTransition, springs, } from '../core/transition.js';
const timing = new Set([
    'type',
    'duration',
    'ease',
    'times',
    'easeTrack',
    'stiffness',
    'damping',
    'mass',
    'bounce',
    'velocity',
    'delay',
    'repeat',
    'repeatType',
    'repeatDelay',
    'acceleration',
    'restitution',
    'layer',
]);
export function valuePlan(options = {}) {
    if (typeof options === 'string') {
        if (!Object.hasOwn(springs, options))
            throw new TypeError(process.env.NODE_ENV !== 'production' ? 'Unknown spring.' : joltErrorCode("JE3K1IS"));
        options = springs[options];
    }
    if (!options ||
        typeof options !== 'object' ||
        Array.isArray(options) ||
        Object.keys(options).some((k) => !timing.has(k)))
        throw new TypeError(process.env.NODE_ENV !== 'production' ? 'Motion value options describe one numeric track.' : joltErrorCode("J4WC7YL"));
    if (options.layer !== undefined &&
        (typeof options.layer !== 'string' ||
            !options.layer ||
            options.layer.startsWith('jolt:')))
        throw new TypeError(process.env.NODE_ENV !== 'production' ? 'A value layer requires a nonempty, nonreserved name.' : joltErrorCode("JDX2XZV"));
    return { ...options };
}
/** Use the native value's range-relative precision, on the shared trajectory compiler. */
export function valueTrack(frames, options, from, velocity, settings) {
    if (typeof frames !== 'number' && !Array.isArray(frames))
        throw new TypeError(process.env.NODE_ENV !== 'production' ? 'Expected numeric keyframes.' : joltErrorCode("JZHYWRZ"));
    const values = (typeof frames === 'number' ? [null, frames] : [...frames]).map((v) => v === null ? from : v);
    if (values.length < 2)
        values.unshift(from);
    if (values.some((v) => typeof v !== 'number' || !Number.isFinite(v)))
        throw new TypeError(process.env.NODE_ENV !== 'production' ? 'Expected finite numeric keyframes.' : joltErrorCode("JHQKWZ4"));
    const transition = resolveTransition(options, 'x', values.length);
    if (transition.curve.type === 'gravity')
        return createTrack('x', values, transition, velocity, settings);
    const base = Math.min(...values), range = Math.max(...values) - base;
    const springVelocity = transition.curve.type === 'spring' ? (transition.curve.velocity ?? velocity) : 0;
    if (!range && !springVelocity)
        return instantTrack('opacity', values.at(-1));
    // Both inherited and explicit velocities are in the original value's units/sec.
    // Normalizing endpoints without normalizing an explicit curve velocity magnifies
    // a release by its range. A zero-distance spring can still carry momentum.
    const span = range || Math.max(1, Math.abs(springVelocity));
    const normalized = transition.curve.type === 'spring' && transition.curve.velocity !== undefined
        ? {
            ...transition,
            curve: { ...transition.curve, velocity: transition.curve.velocity / span },
        }
        : transition;
    const track = createTrack('opacity', values.map((v) => (v - base) / span), normalized, velocity / span, settings);
    return {
        ...track,
        values: track.values.map((v) => base + span * v),
        to: base + span * track.to,
        valueAt: (time) => base + span * track.valueAt(time),
        velocityAt: (time) => span * track.velocityAt(time),
    };
}
import { errorCode as joltErrorCode } from '../core/error-code.js'
//# sourceMappingURL=value-playback.js.map