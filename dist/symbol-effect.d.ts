import type { Animation } from './engine.js';
import type { Target } from './types.js';
export type SymbolEffectName = 'bounce' | 'pulse' | 'scale' | 'variableColor';
export type SymbolEffect = SymbolEffectName | {
    replace: `sys://${string}`;
};
export interface SymbolEffectOptions {
    /** Native playback speed multiplier. Defaults to 1. */
    speed?: number;
    /** Repeat bounce, pulse or variableColor until stopped. Defaults to false. */
    repeat?: boolean;
}
/**
 * Plays an iOS 17+ SF Symbol effect on a NativeScript Image.
 * Scale holds until stopped; replacements also update the Image's src.
 *
 * ```ts
 * symbolEffect(icon, 'bounce')
 * symbolEffect(icon, { replace: 'sys://heart.fill' })
 * ```
 */
export declare function symbolEffect(target: Target, effect: SymbolEffect, options?: SymbolEffectOptions): Animation;
//# sourceMappingURL=symbol-effect.d.ts.map