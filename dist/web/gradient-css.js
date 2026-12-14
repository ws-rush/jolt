import { colorCSS } from './properties.js';
export function linearGradientCSS(angle, colors, stops) {
    return `linear-gradient(${angle}deg,${colors.map((color, i) => `${colorCSS(color)} ${stops[i] * 100}%`).join(',')})`;
}
//# sourceMappingURL=gradient-css.js.map