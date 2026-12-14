import type { PresetName } from './presets.js';
import type { SpringName } from './transition.js';
import type { AnimateOptions, Keyframes, Target } from './types.js';
export type ItemsOptions = AnimateOptions & {
    /** Animate each data item only the first time it shows up. Defaults to false. */
    once?: boolean;
};
/**
 * Plays an animation on each row of a list as it comes on screen. Rows are
 * recycled, so a row that is reused for another item starts over, or settles
 * at the end values when that item was already shown and `once` is set.
 * Returns a function that removes the effect.
 *
 * ```ts
 * animateItems(listView, 'fadeInUp')
 * animateItems(listView, 'fadeInUp', { once: true })
 * ```
 */
export declare function animateItems(list: Target, animation: Keyframes | PresetName, options?: ItemsOptions | SpringName): () => void;
//# sourceMappingURL=items.d.ts.map