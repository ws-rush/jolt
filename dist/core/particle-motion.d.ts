/** Shared ballistic sampling. Time/lifetime are milliseconds; spin is radians/second. */
export declare function sampleParticle(x: number, y: number, vx: number, vy: number, gravity: number, spin: number, lifetime: number, milliseconds: number, fadeOut?: boolean): {
    x: number;
    y: number;
    rotation: number;
    opacity: number;
};
//# sourceMappingURL=particle-motion.d.ts.map