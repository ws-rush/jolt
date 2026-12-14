import { parseColor } from './color.js';
import { reducedMotion } from './config.js';
import { isDerived, valueSource, } from './motion-value.js';
import { cloneFrame, put, projectGradient } from './core/gradient.js';
export { cloneFrame, put, take } from './core/gradient.js';
/** Validate structural/static inputs before touching any existing owner. */
export function gradientPatch(values, count) {
    if (!values || typeof values !== 'object' || Array.isArray(values))
        throw new TypeError(process.env.NODE_ENV !== 'production' ? 'Gradient values must be an object.' : joltErrorCode("JEUDX91"));
    const patch = new Map();
    const add = (key, value, color = false) => {
        if (value === undefined)
            return;
        if (isDerived(value))
            patch.set(key, valueSource(value, color));
        else if (color)
            patch.set(key, parseColor(value));
        else {
            if (typeof value !== 'number' || !Number.isFinite(value))
                throw new RangeError(process.env.NODE_ENV !== 'production' ? `Invalid gradient ${key}: ${String(value)}.` : joltErrorCode("JWO3ECS"));
            if (key === 'radius' && value < 0)
                throw new RangeError(process.env.NODE_ENV !== 'production' ? 'Gradient radius must not be negative.' : joltErrorCode("J6XNKQ3"));
            if (key.startsWith('stop:') && (value < 0 || value > 1))
                throw new RangeError(process.env.NODE_ENV !== 'production' ? 'Gradient stops must be from 0 to 1.' : joltErrorCode("JR0ZPDQ"));
            patch.set(key, value);
        }
    };
    if (values.colors !== undefined) {
        if (!Array.isArray(values.colors) ||
            values.colors.length < 2 ||
            values.colors.length > 8)
            throw new RangeError(process.env.NODE_ENV !== 'production' ? 'A gradient needs between two and eight colors.' : joltErrorCode("JYJGXJ7"));
        count = values.colors.length;
        Array.from(values.colors).forEach((value, i) => {
            if (value === undefined)
                throw new TypeError(process.env.NODE_ENV !== 'production' ? 'Gradient colors cannot be empty.' : joltErrorCode("J35H5IS"));
            add(`color:${i}`, value, true);
        });
    }
    if (values.stops !== undefined) {
        if (!Array.isArray(values.stops) || values.stops.length !== count)
            throw new RangeError(process.env.NODE_ENV !== 'production' ? 'Gradient stops need one value per color.' : joltErrorCode("J4GYMXD"));
        Array.from(values.stops).forEach((value, i) => {
            if (value === undefined)
                throw new TypeError(process.env.NODE_ENV !== 'production' ? 'Gradient stops cannot be empty.' : joltErrorCode("JW8WWWH"));
            add(`stop:${i}`, value);
        });
        if (values.stops.every((value) => typeof value === 'number') &&
            values.stops.some((value, i) => i > 0 && value < values.stops[i - 1]))
            throw new RangeError(process.env.NODE_ENV !== 'production' ? 'Gradient stops must be ordered without going back.' : joltErrorCode("J1N1VAY"));
    }
    else if (values.colors !== undefined) {
        // Preserve the concrete API's rule: replacing colors resets unspecified stops.
        values.colors.forEach((_, i) => patch.set(`stop:${i}`, i / (count - 1)));
    }
    add('angle', values.angle);
    if (values.center !== undefined &&
        (!values.center || typeof values.center !== 'object'))
        throw new TypeError(process.env.NODE_ENV !== 'production' ? 'Gradient center needs x/y components.' : joltErrorCode("J06VVS9"));
    add('x', values.center?.x);
    add('y', values.center?.y);
    add('radius', values.radius);
    return patch;
}
/** Native windows share a source clock. Only setup/commands/window boundaries enter JS. */
export function gradientProgram(base, bindings) {
    const roots = new Map();
    for (const value of bindings.values())
        if (typeof value !== 'number' && !roots.has(value.identity))
            roots.set(value.identity, value.snapshot());
    const moving = [...roots.values()].filter((state) => state.running);
    const remaining = Math.max(base.remaining, ...moving.map((state) => state.track.end - state.elapsed), 0);
    const duration = Math.min(4000, remaining);
    const anchor = moving[0];
    const elapsed = anchor
        ? () => Math.max(0, anchor.time() - anchor.elapsed)
        : base.elapsed;
    const reduced = reducedMotion();
    const at = (delta) => {
        const frame = cloneFrame(base.at(delta));
        for (const [key, source] of bindings) {
            if (typeof source === 'number') {
                put(frame, key, source);
                continue;
            }
            const state = roots.get(source.identity);
            const geometry = key === 'angle' || key === 'x' || key === 'y' || key === 'radius';
            const input = reduced && geometry && state.running
                ? state.track.to
                : state.running
                    ? state.track.valueAt(state.elapsed + delta)
                    : state.value;
            const value = source.read(input);
            if (!Number.isFinite(value))
                throw new RangeError(process.env.NODE_ENV !== 'production' ? `Nonfinite gradient binding: ${key}.` : joltErrorCode("J588ZD6"));
            put(frame, key, value);
        }
        // Project the complete vector without sorting colors. Spring overshoot may
        // merge adjacent stops; their identity and order are retained.
        return projectGradient(frame);
    };
    const current = at(0);
    const steps = Math.max(1, Math.ceil((duration * 60) / 1000));
    const times = Array.from({ length: steps + 1 }, (_, i) => i / steps);
    const frames = times.map((time) => at(time * duration));
    return { current, frames, times, duration, remaining, elapsed, at };
}
import { errorCode as joltErrorCode } from './core/error-code.js'
//# sourceMappingURL=gradient-binding.js.map