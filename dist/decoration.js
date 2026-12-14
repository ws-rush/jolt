import { clampDecoration } from './core/decoration.js';
export { clampDecoration, isDecorationProperty, decorationProperties, } from './core/decoration.js';
import { preserveZeroShadow } from './driver/ios-shadow.js';
import { Color, isAndroid } from '@nativescript/core';
import { layout } from '@nativescript/core/utils/layout-helper';
export const radiusKeys = [
    'borderTopLeftRadius',
    'borderTopRightRadius',
    'borderBottomRightRadius',
    'borderBottomLeftRadius',
];
export const widthKeys = [
    'borderTopWidth',
    'borderRightWidth',
    'borderBottomWidth',
    'borderLeftWidth',
];
const writing = new WeakSet();
export const isWritingDecoration = (view) => writing.has(view);
/** Core lengths may be numbers, px strings or parsed { value, unit } lengths. */
export function dip(value) {
    if (value === undefined || value === null)
        return 0;
    if (typeof value === 'number' && Number.isFinite(value))
        return value;
    if (typeof value === 'string') {
        const match = /^(-?(?:\d+(?:\.\d*)?|\.\d+))(dip|px)?$/.exec(value.trim());
        if (match)
            return Number(match[1]) / (match[2] === 'px' ? layout.getDisplayDensity() : 1);
    }
    if (typeof value === 'object' && 'value' in value && 'unit' in value) {
        const length = value;
        if (Number.isFinite(length.value) && (length.unit === 'dip' || length.unit === 'px'))
            return length.value / (length.unit === 'px' ? layout.getDisplayDensity() : 1);
    }
    throw new TypeError(process.env.NODE_ENV !== 'production' ? 'Decoration animations require finite DIP or px lengths.' : joltErrorCode("J58MMLB"));
}
export function singleShadow(view) {
    const shadows = view.boxShadow;
    if (!Array.isArray(shadows) || shadows.length !== 1 || shadows[0].inset)
        throw new TypeError(process.env.NODE_ENV !== 'production' ? 'Shadow animation requires one existing outer boxShadow.' : joltErrorCode("JYM0LFU"));
    return shadows[0];
}
export function validateDecorationTarget(view, property) {
    const shadow = property.startsWith('shadow');
    const z = property === 'elevation' || property === 'translationZ';
    if ((shadow && isAndroid) || (z && !isAndroid))
        throw new TypeError(process.env.NODE_ENV !== 'production' ? `"${property}" is only supported on ${z ? 'Android' : 'iOS'}.` : joltErrorCode("J15H3UU"));
    if (z)
        return;
    if (view.style.clipPath || view.style.cornerShape === 'squircle')
        throw new TypeError(process.env.NODE_ENV !== 'production' ? 'Decoration animations require circular corners without a clipPath.' : joltErrorCode("J6WIQ22"));
    for (const keys of [radiusKeys, widthKeys]) {
        const values = keys.map((key) => dip(view[key]));
        if (values.some((value) => value !== values[0]))
            throw new TypeError(process.env.NODE_ENV !== 'production' ? 'Decoration animations require uniform border widths and radii.' : joltErrorCode("JQVW7O4"));
    }
    const colors = [
        view.borderTopColor,
        view.borderRightColor,
        view.borderBottomColor,
        view.borderLeftColor,
    ].map((color) => color?.argb ?? 0);
    if (colors.some((color) => color !== colors[0]))
        throw new TypeError(process.env.NODE_ENV !== 'production' ? 'Decoration animations require uniform border colors.' : joltErrorCode("JMQC74R"));
    if (shadow) {
        const value = singleShadow(view);
        for (const length of [
            value.offsetX,
            value.offsetY,
            value.blurRadius,
            value.spreadRadius,
        ])
            dip(length);
    }
    if (property === 'borderRadius' &&
        isAndroid &&
        view.boxShadow &&
        (!Array.isArray(view.boxShadow) || view.boxShadow.length))
        throw new TypeError(process.env.NODE_ENV !== 'production' ? 'Animate Android radius with elevation shadows; CSS boxShadow caches its shape.' : joltErrorCode("JAZLSR0"));
}
export function validateDecorationFrames(property, frames) {
    if (frames.some((value) => value !== null && clampDecoration(property, value) !== value))
        throw new RangeError(process.env.NODE_ENV !== 'production' ? `Invalid keyframes for "${property}".` : joltErrorCode("JFYMAS6"));
}
export function readDecoration(view, property) {
    if (property === 'borderRadius') {
        const radius = !isAndroid ? view.nativeViewProtected?.layer?.cornerRadius : undefined;
        return typeof radius === 'number' ? radius : dip(view.borderTopLeftRadius);
    }
    if (property === 'borderWidth')
        return dip(view.borderTopWidth);
    if (property === 'elevation')
        return view.nativeViewProtected?.getElevation
            ? view.nativeViewProtected.getElevation() / layout.getDisplayDensity()
            : view.androidElevation || 0;
    if (property === 'translationZ')
        return view.nativeViewProtected?.getTranslationZ?.() / layout.getDisplayDensity() || 0;
    const shadow = singleShadow(view);
    if (property === 'shadowOpacity')
        return ((shadow.color?.argb ?? 0xff000000) >>> 24) / 255;
    return property === 'shadowRadius'
        ? dip(shadow.blurRadius) / 2
        : dip(property === 'shadowOffsetX' ? shadow.offsetX : shadow.offsetY);
}
export function writeDecoration(view, property, raw) {
    const value = clampDecoration(property, raw);
    writing.add(view);
    try {
        if (property === 'borderRadius' || property === 'borderWidth')
            view[property] = value;
        else if (property === 'elevation')
            view.androidElevation = value;
        else if (property === 'translationZ')
            view.nativeViewProtected?.setTranslationZ?.(value * layout.getDisplayDensity());
        else {
            const shadow = { ...singleShadow(view) };
            if (property === 'shadowOpacity')
                shadow.color = new Color(((Math.round(value * 255) << 24) | ((shadow.color?.argb ?? 0) & 0xffffff)) >>>
                    0);
            else if (property === 'shadowRadius')
                shadow.blurRadius = value * 2;
            else if (property === 'shadowOffsetX')
                shadow.offsetX = value;
            else
                shadow.offsetY = value;
            view.boxShadow = [shadow];
            if (!isAndroid)
                preserveZeroShadow(view);
        }
    }
    finally {
        writing.delete(view);
    }
}
import { errorCode as joltErrorCode } from './core/error-code.js'
//# sourceMappingURL=decoration.js.map