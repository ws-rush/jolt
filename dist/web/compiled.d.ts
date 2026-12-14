import type { WebAnimation } from './public.js';
import type { Animation as MotionAnimation } from '../core/playback.js';
import type { AnimateOptions, Keyframes, SpringName } from './types.js';
type Call = {
    animation: string | Keyframes;
    options?: AnimateOptions | SpringName;
};
/**
 * Plays `v-motion:inview` with the Web core in browsers without view timelines, which
 * skip the compiled rule. The motion runs once, in time, when the element scrolls in;
 * elements already on screen when this runs stay as they are.
 */
export declare function inViewFallback(calls: Readonly<Record<string, Call>>): void;
/** An effect the build captured from the Web core: see `@rafaelaugusto/jolt/compiler`. */
export interface CompiledEffect {
    group: string;
    keyframes: readonly {
        value: string;
        offset: number;
        easing: string;
    }[];
    delay: number;
    duration: number;
    iterations: number;
    direction: 'normal' | 'alternate';
}
/** A static `animate()` call resolved during the build. */
export interface CompiledMotion {
    effects: readonly CompiledEffect[];
    reduced: readonly CompiledEffect[];
    stagger?: {
        each: number;
        from: 'first' | 'last' | 'center' | number;
    };
    /** When one element's motion looks done, with and without reduced motion. */
    arrival?: readonly [number, number];
}
export interface CompiledRuntime {
    readonly document: Document;
    /** The options a runtime created for a fallback receives. */
    readonly options: {
        reducedMotion?: 'user' | 'always' | 'never';
    };
    reducedMotion(): boolean;
}
/**
 * What static `animate()` calls compiled by the Jolt build plugins run on instead of a
 * Web runtime. `reducedMotion` follows the user preference unless set to always/never.
 */
export declare function compiledRuntime(document: Document, options?: {
    reducedMotion?: 'user' | 'always' | 'never';
}): CompiledRuntime;
/**
 * Plays a compiled call with `element.animate()`: the effects the Web core would create,
 * without the core. Starting another compiled call on the same element and property takes
 * the property over, as `animate()` does; the handle resolves `finished` with whether the
 * motion completed.
 */
export declare function play(runtime: CompiledRuntime, target: HTMLElement | readonly HTMLElement[], motion: CompiledMotion): WebAnimation;
/** Where a compiled sequence step starts: absolute, with the previous one, or after it. */
export type CompiledPosition = number | '<' | {
    offset: number;
} | null;
export type CompiledStep = readonly [
    HTMLElement | readonly HTMLElement[],
    CompiledMotion,
    CompiledPosition?
];
/**
 * Plays a `sequence()` whose steps the build resolved: each step starts when the core would
 * start it, from the arrival the build captured, and plays with `play()`.
 */
export declare function sequence(runtime: CompiledRuntime, steps: readonly CompiledStep[]): MotionAnimation;
/** A static `scrollLinked()` resolved during the build. */
export interface CompiledScroll {
    frames: readonly CompiledScrollFrame[];
    /** Spatial channels held at their last keyframe, as reduced motion plays them. */
    reduced: readonly CompiledScrollFrame[];
    axis: 'x' | 'y';
    /** Pixel offsets on a scroll timeline, or named ranges on the anchor's view timeline. */
    range: readonly [string, string];
    view?: true;
}
export interface CompiledScrollFrame {
    offset: number;
    transform: string;
    opacity: number;
}
export interface CompiledScrollLink {
    readonly execution: 'scroll-timeline' | 'scheduler' | 'released';
    refresh(): void;
    dispose(): void;
}
/**
 * Plays a compiled `scrollLinked()` on a scroll timeline, or on the view timeline of an
 * element range's anchor, as `animation-timeline: scroll()` and `view()` do. Browsers
 * without those timelines load the runtime and link the original keyframes and options.
 */
export declare function scrollLinked(runtime: CompiledRuntime, source: Document | HTMLElement, target: HTMLElement, motion: CompiledScroll, frames: unknown, options: {
    range: unknown;
}): CompiledScrollLink;
export {};
//# sourceMappingURL=compiled.d.ts.map