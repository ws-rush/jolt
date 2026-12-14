import type { PausableAnimation } from './core/playback.js';
import type { Target } from './types.js';
export interface TextOptions {
    /** Composed letters (including emoji), or words. Defaults to 'letter'. */
    by?: 'letter' | 'word';
    /** Milliseconds per piece. Defaults to 400. */
    duration?: number;
    /** Milliseconds between pieces. Defaults to 35. */
    stagger?: number;
    /** Milliseconds before the first piece. Defaults to zero. */
    delay?: number;
    /** Initial vertical offset in DIPs. Defaults to 12. */
    y?: number;
}
/** Reveals the text of a Label without splitting its layout or accessibility element. */
export declare function animateText(target: Target, options?: TextOptions): PausableAnimation;
//# sourceMappingURL=text.d.ts.map