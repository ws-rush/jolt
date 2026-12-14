import type { PresetName } from './presets.js';
import type { SpringName } from './transition.js';
import type { AnimateOptions, Keyframes, Target } from './types.js';
export interface ViewportMargin {
    top?: number;
    right?: number;
    bottom?: number;
    left?: number;
}
export interface ViewportOptions {
    transition?: AnimateOptions | SpringName;
    /** The scrolling ancestor to observe. Defaults to the nearest `ScrollView`. */
    root?: Target | null;
    /** Play each target only the first time it enters. Defaults to true. */
    once?: boolean;
    /** Share of the target that must be inside: 0 to 1, `'some'` or `'all'`. Defaults to `'some'`. */
    amount?: number | 'some' | 'all';
    /** DIPs added to the root's box on every edge, or per edge. Negative values shrink it. */
    margin?: number | ViewportMargin;
    disabled?: boolean;
}
export interface ViewportEntrance {
    readonly disposed: boolean;
    readonly suspended: boolean;
    /** Entrances playing right now. */
    readonly pending: number;
    /** Targets whose entrance played to the end. */
    readonly completed: number;
    update(state: {
        disabled: boolean;
    }): void;
    /** Looks for the scrolling ancestors again and measures every target. */
    refresh(): void;
    suspend(): void;
    resume(): void;
    dispose(): void;
}
/**
 * Plays an entrance when a view scrolls into its `ScrollView`. Scroll and layout
 * events drive it; nothing runs while the content is still.
 *
 * ```ts
 * const entrance = viewportEnter(cards, 'fadeInUp', { once: false, amount: 0.3 })
 * entrance.dispose()
 * ```
 */
export declare function viewportEnter(targets: Target | readonly Target[], animation?: Keyframes | PresetName, options?: ViewportOptions): ViewportEntrance;
//# sourceMappingURL=viewport.d.ts.map