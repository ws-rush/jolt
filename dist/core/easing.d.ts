export type EasingFunction = (progress: number) => number;
export type CubicBezier = readonly [x1: number, y1: number, x2: number, y2: number];
export type EasingName = 'linear' | 'ease' | 'easeIn' | 'easeOut' | 'easeInOut' | 'circIn' | 'circOut' | 'circInOut' | 'backIn' | 'backOut' | 'backInOut' | 'anticipate' | `${'quad' | 'cubic' | 'quart' | 'quint' | 'sine' | 'expo'}${'In' | 'Out' | 'InOut'}`;
export type Easing = EasingName | CubicBezier | EasingFunction;
export declare const linear: EasingFunction;
/** Internal sampler hint. Arbitrary callbacks are never assumed to be band limited. */
export declare const isBuiltinEasing: (ease: EasingFunction) => boolean;
export declare function cubicBezier(x1: number, y1: number, x2: number, y2: number): EasingFunction;
/** The control points a `cubicBezier()` easing was made from. */
export declare const bezierOf: (ease: EasingFunction) => CubicBezier | undefined;
/** Canonical control points also consumed by the standalone SwiftUI adapter generator. */
export declare const timingCurves: {
    readonly linear: readonly [0, 0, 1, 1];
    readonly ease: readonly [0.25, 0.1, 0.25, 1];
    readonly easeIn: readonly [0.42, 0, 1, 1];
    readonly easeOut: readonly [0, 0, 0.58, 1];
    readonly easeInOut: readonly [0.42, 0, 0.58, 1];
};
export declare const isEasingName: (name: unknown) => name is EasingName;
/** The name of a built-in easing function. */
export declare const easingName: (ease: EasingFunction) => EasingName | undefined;
export declare function resolveEasing(easing: Easing): EasingFunction;
//# sourceMappingURL=easing.d.ts.map