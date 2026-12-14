export function layoutExit(input) {
    if (input === undefined || input === false)
        return undefined;
    if (input === 'fadeOut')
        return { opacity: 0, x: 0, y: 0, scale: 1 };
    if (!input ||
        typeof input !== 'object' ||
        Array.isArray(input) ||
        Object.keys(input).some((key) => !['opacity', 'x', 'y', 'scale'].includes(key)))
        throw new TypeError(process.env.NODE_ENV !== 'production' ? 'Layout exit is fadeOut, false, or opacity/x/y/scale.' : joltErrorCode("JN74VM8"));
    const result = {
        opacity: input.opacity ?? 0,
        x: input.x ?? 0,
        y: input.y ?? 0,
        scale: input.scale ?? 1,
    };
    if (!Object.values(result).every(Number.isFinite) ||
        result.opacity < 0 ||
        result.opacity > 1 ||
        result.scale <= 0)
        throw new RangeError(process.env.NODE_ENV !== 'production' ? 'Exit values must be finite, with opacity in [0,1] and positive scale.' : joltErrorCode("J1U99VP"));
    return result;
}
export function exitBudget(value = 8_000_000) {
    if (!Number.isSafeInteger(value) || value <= 0 || value > 32_000_000)
        throw new RangeError(process.env.NODE_ENV !== 'production' ? 'maxSnapshotPixels must be an integer in [1,32000000].' : joltErrorCode("JGQZ2D0"));
    return value;
}
import { errorCode as joltErrorCode } from './error-code.js'
//# sourceMappingURL=layout-exit.js.map