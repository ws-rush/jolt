export interface DragCurve {
    type: 'drag';
    velocity: number;
    friction: number;
    bounds: readonly [number, number];
    snap?: readonly number[];
    rubberband: boolean;
}
/**
 * Milliseconds without a move after which a predicted drag shows the real contact again:
 * a finger or pointer that stops sends no more moves to correct the prediction.
 */
export declare const PREDICTION_TIMEOUT = 40;
export declare const clampDrag: (value: number, [min, max]: readonly [number, number]) => number;
export declare function dragDestination(from: number, curve: DragCurve): number;
/** One precomputed motion. Native keyframes play both the coast and edge recovery. */
export declare function solveDragRelease(from: number, curve: DragCurve): import("./decay.js").DecayMotion | {
    to: number;
    duration: number;
    position: (time: number) => number;
    velocity: (time: number) => number;
};
//# sourceMappingURL=drag-physics.d.ts.map