import { Color } from '@nativescript/core';
import { dip, radiusKeys, widthKeys } from './decoration.js';
import { isColorProperty, validateColorTarget } from './color.js';
export const liveEdges = [...radiusKeys, ...widthKeys];
export const isLiveEdge = (key) => liveEdges.includes(key);
export const isLivePaint = (key) => isColorProperty(key) ||
    isLiveEdge(key) ||
    key === 'borderRadius' ||
    key === 'borderWidth';
export function overlapsLivePaint(a, b) {
    return (a !== b &&
        ((a === 'borderRadius' && radiusKeys.includes(b)) ||
            (b === 'borderRadius' && radiusKeys.includes(a)) ||
            (a === 'borderWidth' && widthKeys.includes(b)) ||
            (b === 'borderWidth' && widthKeys.includes(a))));
}
export function livePaintChanges(property) {
    if (property === 'borderRadius')
        return radiusKeys;
    if (property === 'borderWidth')
        return widthKeys;
    if (property === 'borderColor')
        return ['borderTopColor', 'borderRightColor', 'borderBottomColor', 'borderLeftColor'];
    return [property];
}
export function validateLivePaint(view, property) {
    if (!isLivePaint(property))
        return;
    if (isColorProperty(property))
        validateColorTarget(view, property);
    if (property === 'color') {
        if (view.formattedText)
            throw new TypeError(process.env.NODE_ENV !== 'production' ? 'Live text color requires plain Label/Button text; formatted spans retain their own colors.' : joltErrorCode("J5WPVQM"));
        return;
    }
    if (view.backgroundImage)
        throw new TypeError(process.env.NODE_ENV !== 'production' ? 'Live paint bindings require a solid background without an image or gradient.' : joltErrorCode("JWD0H35"));
    if (view.style.clipPath || view.style.cornerShape === 'squircle')
        throw new TypeError(process.env.NODE_ENV !== 'production' ? 'Live paint requires circular corners without a clipPath.' : joltErrorCode("J4AH9VA"));
    if (property !== 'backgroundColor' &&
        property !== 'borderColor' &&
        view.boxShadow &&
        (!Array.isArray(view.boxShadow) || view.boxShadow.length))
        throw new TypeError(process.env.NODE_ENV !== 'production' ? 'Live paint requires a separate shadow surface; CSS boxShadow caches its geometry.' : joltErrorCode("JH3GI98"));
    for (const key of liveEdges)
        dip(view[key]);
}
export function livePaintConfig(view) {
    return JSON.stringify({
        background: view.backgroundColor instanceof Color
            ? view.backgroundColor.argb >>> 0
            : view.backgroundColor
                ? new Color(view.backgroundColor).argb >>> 0
                : 0,
        colors: [
            'borderTopColor',
            'borderRightColor',
            'borderBottomColor',
            'borderLeftColor',
        ].map((key) => (view[key]?.argb ??
            0xff000000) >>> 0),
        radii: radiusKeys.map((key) => dip(view[key])),
        widths: widthKeys.map((key) => dip(view[key])),
    });
}
import { errorCode as joltErrorCode } from './core/error-code.js'
//# sourceMappingURL=live-paint.js.map