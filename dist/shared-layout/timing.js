import { createTrack } from '../track.js';
import { resolveTransition, springs } from '../transition.js';
export function timing(input) {
    const result = typeof input === 'string' ? springs[input] : (input ?? springs.smooth);
    if (!result || typeof result !== 'object')
        throw new TypeError(process.env.NODE_ENV !== 'production' ? 'Unknown shared layout transition.' : joltErrorCode("J33F9CN"));
    const allowed = new Set([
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
    ]);
    for (const [key, value] of Object.entries(result)) {
        if (!allowed.has(key))
            throw new TypeError(process.env.NODE_ENV !== 'production' ? `Unsupported shared layout transition option: ${key}.` : joltErrorCode("JBURXBN"));
        if (typeof value === 'number' && !Number.isFinite(value))
            throw new RangeError(process.env.NODE_ENV !== 'production' ? `${key} must be finite.` : joltErrorCode("JVGNT38"));
    }
    if (result.type !== undefined && result.type !== 'spring' && result.type !== 'tween')
        throw new TypeError(process.env.NODE_ENV !== 'production' ? 'Unknown shared layout transition type.' : joltErrorCode("J2EXYB1"));
    const spring = result;
    for (const key of ['stiffness', 'mass'])
        if (spring[key] !== undefined && spring[key] <= 0)
            throw new RangeError(process.env.NODE_ENV !== 'production' ? `${key} must be positive.` : joltErrorCode("JF4GAJC"));
    if (spring.damping !== undefined && spring.damping < 0)
        throw new RangeError(process.env.NODE_ENV !== 'production' ? 'damping must be nonnegative.' : joltErrorCode("J3NSY0F"));
    // Validate before touching the visible tree.
    const resolved = resolveTransition(result, 'x', 2);
    if (resolved.curve.type === 'spring' &&
        result.duration !== undefined &&
        result.duration <= 0)
        throw new RangeError(process.env.NODE_ENV !== 'production' ? 'Spring duration must be positive.' : joltErrorCode("JKWP1GD"));
    if ((result.duration ?? 0) > 30_000 || (result.delay ?? 0) > 30_000)
        throw new RangeError(process.env.NODE_ENV !== 'production' ? 'Shared layout playback must finish within 30 seconds.' : joltErrorCode("J9GP59U"));
    return { ...result };
}
export function tracks(flight, destination, transition, initialVelocity) {
    const state = JSON.parse(flight.state());
    const geometry = destination.map((to, index) => {
        const property = index === 4 ? 'borderRadius' : 'x';
        return createTrack(property, [state.pose[index >= 5 ? index + 1 : index], to], resolveTransition(transition, property, 2), (index === 0 ? initialVelocity?.x : index === 1 ? initialVelocity?.y : undefined) ??
            state.velocity[index >= 5 ? index + 1 : index] ??
            0);
    });
    const duration = Math.max(...geometry.map((track) => track.end));
    if (!Number.isFinite(duration) || duration > 30_000)
        throw new RangeError(process.env.NODE_ENV !== 'production' ? 'Shared layout playback must finish within 30 seconds.' : joltErrorCode("J9GP59U"));
    const blend = createTrack('opacity', [0, 1], resolveTransition({ duration: 180, ease: 'linear' }, 'opacity', 2), 0);
    return JSON.stringify({
        tracks: [...geometry.slice(0, 5), blend, ...geometry.slice(5)].map((track) => {
            const times = track.times.map((time) => track.delay + time * track.duration);
            const values = [...track.values];
            if (track.delay > 0) {
                times.unshift(0);
                values.unshift(values[0]);
            }
            return { times, values };
        }),
    });
}
import { errorCode as joltErrorCode } from '../core/error-code.js'
//# sourceMappingURL=timing.js.map