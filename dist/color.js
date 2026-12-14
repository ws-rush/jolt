export { colorMixer, isColorProperty } from './core/color.js';
import { Button, Color, Label, TextBase, isIOS } from '@nativescript/core';
export function parseColor(value) {
    if (value instanceof Color)
        return value.argb >>> 0;
    if (typeof value !== 'string' || !Color.isValid(value))
        throw new TypeError(process.env.NODE_ENV !== 'production' ? `Invalid animation color: ${String(value)}.` : joltErrorCode("JE6BDUN"));
    return new Color(value).argb >>> 0;
}
export function readColor(view, property) {
    const value = property === 'borderColor' ? view.borderTopColor : view[property];
    return value instanceof Color
        ? value.argb >>> 0
        : property === 'backgroundColor'
            ? 0
            : 0xff000000;
}
export function validateColorTarget(view, property) {
    if (property === 'color' &&
        !(isIOS ? view instanceof Label || view instanceof Button : view instanceof TextBase))
        throw new TypeError(process.env.NODE_ENV !== 'production' ? 'Text color animation requires a Label or Button on iOS, or a TextBase on Android.' : joltErrorCode("JE8M3UV"));
    if (property === 'borderColor') {
        const colors = [
            view.borderTopColor,
            view.borderRightColor,
            view.borderBottomColor,
            view.borderLeftColor,
        ];
        if (colors.some((color) => (color?.argb ?? 0xff000000) !== (colors[0]?.argb ?? 0xff000000)))
            throw new TypeError(process.env.NODE_ENV !== 'production' ? 'borderColor animation requires the same starting color on every edge.' : joltErrorCode("J21WU61"));
    }
}
import { errorCode as joltErrorCode } from './core/error-code.js'
//# sourceMappingURL=color.js.map