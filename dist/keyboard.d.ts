import type { Transition } from './transition.js';
import type { Target } from './types.js';
export interface KeyboardOptions {
    /** DIPs kept between the view's bottom edge and the keyboard. Defaults to zero. */
    offset?: number;
}
export interface KeyboardState {
    /** Whether a docked software keyboard covers part of the window. */
    readonly visible: boolean;
    /** DIPs of the window the keyboard covers, from its bottom edge. Zero when hidden or floating. */
    readonly height: number;
    /** Milliseconds the keyboard takes to get there. Zero when it changes at once. */
    readonly duration: number;
    /** The keyboard's own timing, to pass to `animate()` and move in step with it. */
    readonly transition: Transition;
}
/**
 * Calls back whenever the keyboard shows, hides or changes height, with how much
 * of the window it covers and its timing. Returns a cleanup function.
 *
 * ```ts
 * const off = onKeyboard(({ visible, transition }) => {
 *   animate(header, { scale: visible ? 0.8 : 1 }, transition)
 * })
 * ```
 */
export declare function onKeyboard(callback: (keyboard: KeyboardState) => void): () => void;
/** The last state reported while someone listens. */
export declare function currentKeyboard(): KeyboardState;
/**
 * Lifts the view by its overlap with the software keyboard, at the keyboard's
 * own speed and curve, and lets it back down when the keyboard hides.
 * Returns a function that removes the effect.
 *
 * ```ts
 * const release = followKeyboard(composer)
 * followKeyboard(sendButton, { offset: 12 })
 * ```
 */
export declare function followKeyboard(target: Target, options?: KeyboardOptions): () => void;
//# sourceMappingURL=keyboard.d.ts.map