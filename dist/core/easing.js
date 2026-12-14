export const linear = (p) => p;
const builtins = new WeakSet([linear]);
const beziers = new WeakMap();
/** Internal sampler hint. Arbitrary callbacks are never assumed to be band limited. */
export const isBuiltinEasing = (ease) => builtins.has(ease);
export function cubicBezier(x1, y1, x2, y2) {
    if (x1 === y1 && x2 === y2)
        return linear;
    const cx = 3 * x1;
    const bx = 3 * (x2 - x1) - cx;
    const ax = 1 - cx - bx;
    const cy = 3 * y1;
    const by = 3 * (y2 - y1) - cy;
    const ay = 1 - cy - by;
    const sampleX = (t) => ((ax * t + bx) * t + cx) * t;
    const sampleY = (t) => ((ay * t + by) * t + cy) * t;
    const slopeX = (t) => (3 * ax * t + 2 * bx) * t + cx;
    const solveX = (x) => {
        let t = x;
        for (let i = 0; i < 8; i++) {
            const error = sampleX(t) - x;
            if (Math.abs(error) < 1e-7)
                return t;
            const slope = slopeX(t);
            if (Math.abs(slope) < 1e-6)
                break;
            t -= error / slope;
        }
        let low = 0;
        let high = 1;
        t = x;
        for (let i = 0; i < 40; i++) {
            const value = sampleX(t);
            if (Math.abs(value - x) < 1e-7)
                break;
            if (value < x)
                low = t;
            else
                high = t;
            t = (low + high) / 2;
        }
        return t;
    };
    const result = (p) => (p <= 0 ? 0 : p >= 1 ? 1 : sampleY(solveX(p)));
    builtins.add(result);
    beziers.set(result, [x1, y1, x2, y2]);
    return result;
}
/** The control points a `cubicBezier()` easing was made from. */
export const bezierOf = (ease) => beziers.get(ease);
const backIn = cubicBezier(0.36, 0, 0.66, -0.56);
const circIn = (p) => 1 - Math.sqrt(1 - Math.min(p * p, 1));
const reverse = (easing) => (p) => 1 - easing(1 - p);
const mirror = (easing) => (p) => p <= 0.5 ? easing(2 * p) / 2 : (2 - easing(2 * (1 - p))) / 2;
const family = (name, easeIn) => ({
    [`${name}In`]: easeIn,
    [`${name}Out`]: reverse(easeIn),
    [`${name}InOut`]: mirror(easeIn),
});
/** Canonical control points also consumed by the standalone SwiftUI adapter generator. */
export const timingCurves = {
    linear: [0, 0, 1, 1],
    ease: [0.25, 0.1, 0.25, 1],
    easeIn: [0.42, 0, 1, 1],
    easeOut: [0, 0, 0.58, 1],
    easeInOut: [0.42, 0, 0.58, 1],
};
const easings = {
    linear,
    ease: cubicBezier(...timingCurves.ease),
    easeIn: cubicBezier(...timingCurves.easeIn),
    easeOut: cubicBezier(...timingCurves.easeOut),
    easeInOut: cubicBezier(...timingCurves.easeInOut),
    circIn,
    circOut: reverse(circIn),
    circInOut: mirror(circIn),
    backIn,
    backOut: reverse(backIn),
    backInOut: mirror(backIn),
    anticipate: (p) => p <= 0.5 ? backIn(2 * p) / 2 : p >= 1 ? 1 : 1 - Math.pow(2, 10 - 20 * p) / 2,
    ...family('quad', (p) => p ** 2),
    ...family('cubic', (p) => p ** 3),
    ...family('quart', (p) => p ** 4),
    ...family('quint', (p) => p ** 5),
    ...family('sine', (p) => (p >= 1 ? 1 : 1 - Math.cos((p * Math.PI) / 2))),
    ...family('expo', (p) => (p <= 0 ? 0 : 2 ** (10 * p - 10))),
};
Object.values(easings).forEach((ease) => builtins.add(ease));
const names = new Map(Object.entries(easings).map(([name, ease]) => [ease, name]));
export const isEasingName = (name) => typeof name === 'string' && Object.hasOwn(easings, name);
/** The name of a built-in easing function. */
export const easingName = (ease) => names.get(ease);
export function resolveEasing(easing) {
    if (typeof easing === 'function')
        return easing;
    if (typeof easing === 'string') {
        const resolved = easings[easing];
        if (!resolved)
            throw new Error(process.env.NODE_ENV !== 'production' ? `Unknown easing "${easing}".` : joltErrorCode("JQAZZTY"));
        return resolved;
    }
    return cubicBezier(...easing);
}
import { errorCode as joltErrorCode } from './error-code.js'
//# sourceMappingURL=easing.js.map