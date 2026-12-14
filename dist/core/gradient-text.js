export function resolveGradientText(options, parse) {
    if (!Array.isArray(options.colors) ||
        options.colors.length < 2 ||
        options.colors.length > 8)
        throw new TypeError(process.env.NODE_ENV !== 'production' ? 'Gradient text needs 2..8 colors.' : joltErrorCode("JKASHAB"));
    const colors = Array.from(options.colors, parse);
    const stops = options.stops
        ? Array.from(options.stops)
        : colors.map((_, i) => i / (colors.length - 1));
    if (stops.length !== colors.length ||
        stops.some((stop, i) => !Number.isFinite(stop) || stop < 0 || stop > 1 || (i > 0 && stop < stops[i - 1])))
        throw new TypeError(process.env.NODE_ENV !== 'production' ? 'Gradient stops must be ordered in 0..1 and match colors.' : joltErrorCode("JNP6P7J"));
    const paint = {
        colors,
        stops,
        angle: options.angle ?? 0,
        sheen: options.sheen?.color === undefined ? 0xbfffffff : parse(options.sheen.color),
        width: options.sheen?.width ?? 0.3,
    };
    const direction = options.sheen?.direction ?? 'right';
    if (direction !== 'left' && direction !== 'right')
        throw new TypeError(process.env.NODE_ENV !== 'production' ? 'Invalid text sheen direction.' : joltErrorCode("JCTQNGR"));
    if (!Number.isFinite(paint.angle) ||
        !Number.isFinite(paint.width) ||
        paint.width <= 0 ||
        paint.width > 1)
        throw new TypeError(process.env.NODE_ENV !== 'production' ? 'Invalid text gradient angle or sheen width.' : joltErrorCode("J8S7OMW"));
    return { paint, direction };
}
import { errorCode as joltErrorCode } from './error-code.js'
//# sourceMappingURL=gradient-text.js.map