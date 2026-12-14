import type { Target } from './types.js';
import { type EffectHandle } from './effect-handle.js';
import { type ParticleOptions, type ConfettiOptions } from './core/particle-settings.js';
export type { ConfettiOptions, ParticleOptions, ParticleSettings, } from './core/particle-settings.js';
/** Bursts from the target's center into its window. Returns a cleanup with pause controls. */
export declare function confetti(target: Target, options?: ConfettiOptions): EffectHandle;
/** Adds a native particle emitter to the target. Returns a cleanup with pause controls. */
export declare function particles(target: Target, options?: ParticleOptions): EffectHandle;
//# sourceMappingURL=particles.d.ts.map