export interface ConfettiOptions {
    /** Approximate number of particles in the burst. Defaults to 80. */
    count?: number;
    colors?: readonly string[];
}
export interface ParticleOptions {
    colors?: readonly string[];
    shape?: 'circle' | 'rectangle' | 'ring';
    /** Center point, or a line across the top/bottom of the target. */
    source?: 'center' | 'top' | 'bottom';
    /** Total particles per second, shared across all colors. Defaults to 20. */
    rate?: number;
    /** Particle lifetime in milliseconds. Defaults to 3000. */
    lifetime?: number;
    /** Longest side in DIPs. Defaults to 6. */
    size?: number;
    /** DIPs per second. Defaults to 60. */
    velocity?: number;
    velocityRange?: number;
    /** Degrees clockwise from right: -90 is up, 90 is down. Defaults to -90. */
    angle?: number;
    /** Emission cone in degrees, from 0 to 360. Defaults to 30. */
    spread?: number;
    /** Downward acceleration in DIPs per second squared. Defaults to 0. */
    gravity?: number;
    /** Degrees per second. Defaults to 0. */
    spin?: number;
    spinRange?: number;
    /** Fade each particle over its lifetime. Defaults to true. */
    fadeOut?: boolean;
    /** Emit for this many milliseconds, then let particles expire. Omit to keep emitting. */
    duration?: number;
}
export type ParticleSettings = Required<Omit<ParticleOptions, 'duration'>> & {
    duration?: number;
};
export declare function particleSettings(options: ParticleOptions, validColor: (color: string) => boolean, burst?: boolean): ParticleSettings;
export declare function particleNumber(name: string, value: number, min: number, max: number): number;
//# sourceMappingURL=particle-settings.d.ts.map