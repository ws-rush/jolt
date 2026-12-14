import { type View } from '@nativescript/core';
import { type ColorValue } from './color.js';
import type { Animation } from './engine.js';
import { type SpringName, type Transition } from './transition.js';
import type { Target } from './types.js';
import { type GradientBindings, type GradientPatch } from './gradient-binding.js';
export type { GradientBindings } from './gradient-binding.js';
export type GradientType = 'linear' | 'radial' | 'conic';
export interface GradientValues {
    /** Two to eight colors. Animating keeps the count. */
    colors?: readonly ColorValue[];
    /** Where each color sits, from 0 to 1. Evenly spaced by default. */
    stops?: readonly number[];
    /** Degrees, like CSS: `linear` points this way (180 runs top to bottom), `conic` starts here (0 is up). */
    angle?: number;
    /** `radial` and `conic`: the center, in fractions of the view's width and height. */
    center?: {
        readonly x: number;
        readonly y: number;
    };
    /** `radial`: the radius, in fractions of the view's shorter side. */
    radius?: number;
}
export interface GradientOptions extends GradientBindings {
    type: GradientType;
    colors: NonNullable<GradientBindings['colors']>;
}
export interface Gradient {
    readonly type: GradientType;
    /** Animates to new values from the ones on screen. Colors and stops keep their count. */
    animate(values: GradientValues, transition?: Transition | SpringName): Animation;
    /** Applies values at once, stopping the animation in progress. */
    set(values: GradientValues): void;
    /** Holds the current frame and detaches all gradient bindings; sources keep running. */
    stop(): void;
    /** Attach mixed static/value components. Cleanup holds their current values; newer owners survive. */
    bind(values: GradientBindings): () => void;
    /** Whether this gradient is explicitly suspended (independent of app/view lifecycle). */
    readonly suspended: boolean;
    /** Hold and detach source subscriptions until resume; source playback is not paused. */
    suspend(): void;
    /** Catch up to current source positions and reattach once. */
    resume(): void;
    /** Takes the gradient off the view. */
    remove(): void;
}
import type { GradientFrame } from './core/gradient.js';
export type { GradientFrame } from './core/gradient.js';
export interface GradientTiming {
    duration: number;
    delay: number;
    repeat: number;
    reverse: boolean;
}
export interface GradientPainter {
    paint(frame: GradientFrame): void;
    /** Plays sampled frames natively; `onEnd(false)` when cancelled. */
    play(frames: readonly GradientFrame[], times: readonly number[], timing: GradientTiming, onEnd: (finished: boolean) => void): {
        cancel(): void;
        control?(elapsed: number, paused: boolean): void;
    };
    remove(): void;
}
type PainterFactory = (view: View, type: GradientType) => GradientPainter | undefined;
/** Test seam, like `setDriver`. */
export declare function setGradientPainter(next: PainterFactory | undefined): void;
/**
 * Paints a native gradient behind a layout's children and animates it.
 *
 * ```ts
 * const glow = gradient(halo, { type: 'radial', colors: ['#FF0080', '#7928CA00'], radius: 0.8 })
 * glow.animate({ center: { x: 0.8, y: 0.2 }, radius: 1.2 }, { duration: 2000 })
 * ```
 */
export declare function gradient(target: Target, options: GradientOptions): Gradient;
/** Validate declarative replacements before removing their current native layer. */
export declare function prepareGradient(options: GradientOptions): {
    frame: GradientFrame;
    patch: GradientPatch;
};
/** One frame between two states. Geometry follows the curve, overshoot included; colors and stops stay between their ends. */
export declare function mix(from: GradientFrame, to: GradientFrame, progress: number, reduced?: boolean): GradientFrame;
/**
 * The points a platform gradient needs, in unit coordinates of a `width` × `height` box.
 * Linear follows CSS: the line runs through the center at `angle` and is long enough
 * for the corners to get the first and last colors.
 */
export declare function gradientPoints(type: GradientType, frame: GradientFrame, width: number, height: number): {
    start: {
        x: number;
        y: number;
    };
    end: {
        x: number;
        y: number;
    };
};
//# sourceMappingURL=gradient.d.ts.map