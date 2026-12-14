import type { Target } from './types.js';
import { type EffectHandle } from './effect-handle.js';
export interface ShimmerOptions {
    /** Milliseconds per sweep. Defaults to 1500. */
    duration?: number;
}
/**
 * Sweeps a native gradient mask across a placeholder until stopped.
 * Waits for layout, respects Reduce Motion and pauses while the view is unloaded.
 * Returns an idempotent cleanup function that can also `pause()`/`play()` and
 * `suspend()`/`resume()` the sweep.
 */
export declare function shimmer(target: Target, options?: ShimmerOptions): EffectHandle;
//# sourceMappingURL=shimmer.d.ts.map