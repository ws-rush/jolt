export interface StaggerSpacing {
    each: number;
    from?: 'first' | 'last' | 'center' | number;
}
export type StaggerInput = number | StaggerSpacing | undefined;
/** Milliseconds the target at `index` waits among `count` targets that start together. */
export declare function staggerDelay(stagger: StaggerInput, index: number, count: number): number;
export declare function checkStagger<T extends StaggerInput>(stagger: T): T;
/**
 * Delays for the targets that enter in one pass, in arrival order. A target that
 * enters alone starts at once; the origin counts within the pass.
 */
export declare function arrivalDelays(stagger: StaggerInput, count: number): number[];
//# sourceMappingURL=stagger.d.ts.map