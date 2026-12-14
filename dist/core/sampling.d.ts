/** Maximum linear interpolation error in property units, not screen pixels. */
export interface SamplingOptions {
    duration: number;
    position(time: number): number;
    tolerance: number;
    /** Bound on linear interpolation error across this complete interval. */
    errorBound?(start: number, end: number): number;
    /** Playback milliseconds per source millisecond. */
    slowdown?: number;
    /** Unknown user functions retain at least 120 uniform intervals per second. */
    custom?: boolean;
    /** Mandatory times in source milliseconds, including piecewise curve seams. */
    breakpoints?: readonly number[];
    /** Non-expansive property clamp and the values where its slope changes. */
    projection?: {
        apply(value: number): number;
        breaks: readonly number[];
    };
}
export declare const MAX_SAMPLE_INTERVALS = 6000;
export interface SampledCurve {
    times: number[];
    values: number[];
    sampling: {
        method: 'adaptive' | 'uniform-fallback';
        tolerance: number;
        /** Only true when every accepted interval passed an analytical bound. */
        bounded: boolean;
        evaluations: number;
        reason?: 'sample-limit' | 'evaluation-limit' | 'invalid-bound';
    };
}
/** Curves are sampled only at setup. Work and output are bounded independently. */
export declare function sampleCurve(options: SamplingOptions): SampledCurve;
//# sourceMappingURL=sampling.d.ts.map