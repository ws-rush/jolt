import { colorMixer } from '../core/color.js';
export const transformProperties = [
    'x',
    'y',
    'rotate',
    'rotateX',
    'rotateY',
    'scaleX',
    'scaleY',
    'opacity',
];
export const sides = ['Top', 'Right', 'Bottom', 'Left'];
export const corners = ['TopLeft', 'TopRight', 'BottomRight', 'BottomLeft'];
export const shadowProperties = [
    'shadowOpacity',
    'shadowRadius',
    'shadowOffsetX',
    'shadowOffsetY',
    'shadowColor',
];
export const colorProperties = [
    'backgroundColor',
    'color',
    'shadowColor',
    ...sides.map((s) => `border${s}Color`),
];
export const radiusProperties = corners.map((c) => `border${c}Radius`);
export const properties = [
    ...transformProperties,
    ...colorProperties,
    'shadowOpacity',
    'shadowRadius',
    'shadowOffsetX',
    'shadowOffsetY',
    ...sides.map((s) => `border${s}Width`),
    ...radiusProperties.flatMap((p) => [`${p}X`, `${p}Y`]),
];
export const keyframeProperties = [
    ...properties,
    ...radiusProperties,
    'scale',
    'borderColor',
    'borderWidth',
    'borderRadius',
];
export const isColor = (p) => colorProperties.includes(p);
export const isTransform = (p) => transformProperties.includes(p);
export const isShadow = (p) => shadowProperties.includes(p);
export const clampPaint = (p, value) => isColor(p) || p === 'shadowOffsetX' || p === 'shadowOffsetY'
    ? value
    : p === 'shadowOpacity'
        ? Math.min(1, Math.max(0, value))
        : Math.max(0, value);
export const isRadius = (p) => p.includes('Radius');
export const coreProperty = (p) => isTransform(p)
    ? p
    : isColor(p)
        ? p === 'shadowColor'
            ? 'color'
            : p === 'backgroundColor' || p === 'color'
                ? p
                : 'borderColor'
        : isShadow(p)
            ? p
            : isRadius(p)
                ? 'borderRadius'
                : 'borderWidth';
export const cssName = (p) => p.replace(/[A-Z]/g, (c) => `-${c.toLowerCase()}`);
export function expand(p) {
    if (p === 'scale')
        return ['scaleX', 'scaleY'];
    if (p === 'borderColor')
        return sides.map((s) => `border${s}Color`);
    if (p === 'borderWidth')
        return sides.map((s) => `border${s}Width`);
    if (p === 'borderRadius')
        return radiusProperties.flatMap((r) => [`${r}X`, `${r}Y`]);
    if (radiusProperties.includes(p))
        return [`${p}X`, `${p}Y`];
    return [p];
}
export const colorCSS = (n) => `rgba(${(n >>> 16) & 255}, ${(n >>> 8) & 255}, ${n & 255}, ${(n >>> 24) / 255})`;
export function mixValue(p, a, b, progress) {
    return isColor(p) ? colorMixer(a, b)(progress) : a + (b - a) * progress;
}
//# sourceMappingURL=properties.js.map