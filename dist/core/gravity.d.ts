export interface GravityMotion {
    duration: number;
    /** Exact impact and turning-point times, in milliseconds. */
    breakpoints: number[];
    position(time: number): number;
    velocity(time: number): number;
    interpolationError(start: number, end: number): number;
}
export declare const DEFAULT_ACCELERATION = 1800;
export declare const DEFAULT_RESTITUTION = 0.55;
/** Ballistic flights against one fixed boundary; no numerical integration or frame loop. */
export declare function solveGravity(from: number, to: number, acceleration: number, restitution: number, velocity: number, precision: number): GravityMotion;
//# sourceMappingURL=gravity.d.ts.map