import type { Target } from './types.js';
import { type LoaderStyle } from './core/loading.js';
import { type EffectHandle } from './effect-handle.js';
export type { LoaderStyle };
export interface LoaderOptions {
    /** Defaults to 'dots'. */
    style?: LoaderStyle;
    /** A NativeScript color string. Defaults to '#71717a'. */
    color?: string;
    /** Maximum width and height in DIPs, fitted inside the target. Defaults to 48. */
    size?: number;
    /** Milliseconds per cycle. Defaults to 1200. */
    duration?: number;
}
/**
 * Adds a centered native loading indicator. Returns an idempotent cleanup
 * that can also `pause()`/`play()` and `suspend()`/`resume()` the cycle.
 * Unloading releases native resources; loading resumes until explicitly stopped.
 * Reduce Motion keeps the indicator static.
 */
export declare function loader(target: Target, options?: LoaderOptions): EffectHandle;
//# sourceMappingURL=loader.d.ts.map