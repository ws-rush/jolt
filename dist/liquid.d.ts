import type { Target } from './types.js';
export interface LiquidOptions {
    /** Amount of internal deformation, from 0 to 1. Defaults to 0.7. */
    intensity?: number;
    /** Milliseconds per seamless cycle. Defaults to 8000. */
    duration?: number;
}
export interface LiquidEffect {
    /** Freeze the current deformation. */
    pause(): void;
    /** Continue from the paused deformation. */
    resume(): void;
    /** Remove the effect and restore the image. Idempotent. */
    stop(): void;
}
/** Deforms a raster image with native iOS texture warps. Android leaves it unchanged. */
export declare function liquid(target: Target, options?: LiquidOptions): LiquidEffect;
//# sourceMappingURL=liquid.d.ts.map