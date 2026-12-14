/** Validate before any running animation is interrupted. */
export function resolveHaptic(haptic) {
    if (haptic === undefined || haptic === false)
        return undefined;
    const options = typeof haptic === 'string' ? { style: haptic } : haptic;
    if (!options || !['light', 'medium', 'heavy'].includes(options.style))
        throw new TypeError(process.env.NODE_ENV !== 'production' ? 'Haptic style must be light, medium or heavy.' : joltErrorCode("J4QSNC2"));
    const times = options.times;
    if (times !== undefined &&
        (!Array.isArray(times) ||
            times.length === 0 ||
            Array.from(times).some((time, i) => !Number.isFinite(time) ||
                time <= 0 ||
                time > 1 ||
                (i > 0 && time <= times[i - 1]))))
        throw new RangeError(process.env.NODE_ENV !== 'production' ? 'Haptic times must be increasing points greater than 0 and at most 1.' : joltErrorCode("J1TGG2J"));
    return { style: options.style, times: times && [...times] };
}
import { errorCode as joltErrorCode } from './error-code.js'
//# sourceMappingURL=haptic.js.map