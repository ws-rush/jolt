import type { SpringName } from './transition.js';
import type { AnimateOptions, Keyframes, Target } from './types.js';
/**
 * Animates the view to `pressed` while a finger is on it, and back once it's lifted.
 * Returns a function that removes the effect.
 *
 * ```ts
 * press(button)
 * press(card, { scale: 0.97, opacity: 0.85 })
 * ```
 */
export declare function press(target: Target, pressed?: Keyframes, options?: AnimateOptions | SpringName): () => void;
//# sourceMappingURL=press.d.ts.map