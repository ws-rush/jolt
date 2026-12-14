import type { PausableAnimation } from './core/playback.js';
import type { Target } from './types.js';
export interface RollOptions {
    /** Turns a number into the text to show. Defaults to `String`. */
    format?: (value: number) => string;
    /** How long the spring feels, in milliseconds. Defaults to 600. */
    duration?: number;
    /** Spring bounce, from -1 to 1. Defaults to 0.2. */
    bounce?: number;
    /** Milliseconds between changed positions, counted from the right. Defaults to zero. */
    stagger?: number;
    /** Milliseconds before the first position moves. Defaults to zero. */
    delay?: number;
    /** `auto` rolls up to a higher number and down to a lower one. Defaults to `auto`. */
    direction?: 'auto' | 'up' | 'down';
    /** Tabular figures on the native label, so every digit takes the same width. Defaults to true. */
    tabular?: boolean;
}
/**
 * Changes a Label's text and rolls the digits that differ, each one sliding
 * out while its replacement slides in. The label holds the final text from the
 * start; only the drawing moves.
 *
 * ```ts
 * rollTo(balance, 1249.9, { format: (n) => n.toFixed(2) })
 * ```
 */
export declare function rollTo(target: Target, value: number | string, options?: RollOptions): PausableAnimation;
//# sourceMappingURL=roll.d.ts.map