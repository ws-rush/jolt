import type { CurveDescription, CurveRef } from '../../core/description.js';
export declare const springs: Readonly<Record<string, CurveDescription>>;
export declare const timingKeys: string[];
export type Frame = number | string;
/** One property's motion, timed from its run's origin in milliseconds. */
export interface Segment {
    start: number;
    duration: number;
    frames: readonly Frame[];
    offsets: readonly number[];
    /** CSS easing between consecutive frames. */
    easings: readonly string[];
    /** Extra plays after the first; Infinity repeats forever. */
    repeat: number;
    alternate: boolean;
    /** Position along the frames, 0 to 1, at a time from the segment start. */
    progress(time: number): number;
    /** Numeric value at a time from the segment start. */
    at?(time: number): number;
    /** Units per second. */
    speed?(time: number): number;
    spring?: {
        stiffness: number;
        damping: number;
        mass: number;
    };
    /** When a spring looks done, from the segment start; sequences move on then. */
    arrival: number;
}
export declare const length: (segment: Segment) => number;
/** Time inside one play, with `alternate` plays running backwards. */
export declare function local(segment: Segment, time: number): number;
export declare function curveOf(ref: CurveRef | undefined, curves: Readonly<Record<string, CurveDescription>>): CurveDescription;
/** A CSS `linear()` easing through `progress` sampled on [0, span]. */
export declare function progressCSS(progress: (time: number) => number, span: number, step: number): string;
export declare const isSpring: (curve: CurveDescription, property: string, frames: number) => boolean;
/** `velocity` is in units per second along the property, from the interrupted motion. */
export declare function segment(property: string, curve: CurveDescription, frames: readonly Frame[], start: number, velocity: number, slowdown?: number): Segment;
/** The same merge as `animate()` options over a preset or a per-property override. */
export declare function merged(base: CurveDescription, override?: CurveDescription): CurveDescription;
//# sourceMappingURL=curve.d.ts.map