export interface DecayMotion {
    duration: number;
    to: number;
    position(time: number): number;
    velocity(time: number): number;
    interpolationError(start: number, end: number): number;
}
/** Velocity retains this fraction every millisecond, independently of the display's refresh rate. */
export declare const DEFAULT_FRICTION = 0.998;
/** Exponential motion, with velocity in units per second and time in milliseconds. */
export declare function solveDecay(from: number, velocity: number, friction: number, precision: number): DecayMotion;
//# sourceMappingURL=decay.d.ts.map