export interface SpringPhysics {
    stiffness: number;
    damping: number;
    mass: number;
}
export interface SpringParams {
    stiffness?: number;
    damping?: number;
    mass?: number;
    bounce?: number;
    duration?: number;
}
export interface SpringMotion {
    /** Milliseconds until the spring settles. */
    duration: number;
    position(time: number): number;
    /** Units per second. */
    velocity(time: number): number;
    /** Conservative linear interpolation error, including the final settlement snap. */
    interpolationError(start: number, end: number): number;
}
export declare function springPhysics({ stiffness, damping, mass, bounce, duration, }: SpringParams): SpringPhysics;
export declare function springTrajectory({ stiffness, damping, mass }: SpringPhysics, from: number, to: number, velocity: number): {
    position: (time: number) => number;
    displacement: (time: number) => number;
    velocity: (time: number) => number;
    exactVelocity: (time: number) => number;
    interpolationError: (start: number, end: number) => number;
};
export declare function solveSpring(physics: SpringPhysics, from: number, to: number, velocity: number, precision: number): SpringMotion;
//# sourceMappingURL=spring.d.ts.map