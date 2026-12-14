import type { MotionDocument } from '../core/description.js';
import { type WebInteraction } from './interaction.js';
import { type ScrollHost } from './scroll-host.js';
export type WebSwipeDirection = 'left' | 'right';
export interface WebSwipeToDismissOptions {
    /** Which way the row can leave. Defaults to `both`. */
    direction?: WebSwipeDirection | 'both';
    /** Fade the row as it leaves. Defaults to true. */
    fade?: boolean;
    /** Called once the row has settled outside; the application removes it. */
    onDismiss?: (direction: WebSwipeDirection) => void;
}
export interface WebSwipeToDismiss extends WebInteraction {
    /** `scroll-timeline` when the fade runs on the compositor, `scheduler` otherwise. */
    readonly execution: 'scroll-timeline' | 'scheduler';
    /** Where the row settled outside, or null while it rests. */
    readonly dismissed: WebSwipeDirection | null;
    dismiss(direction?: WebSwipeDirection): void;
    reset(): void;
    remeasure(): void;
}
/**
 * A swipe as an interaction description, the shape of the #630 swipe fixture: a
 * horizontal pan, a rest stop, dismiss stops one width away and a fade by distance.
 */
export declare function swipeDescription(width: number, direction: WebSwipeDirection | 'both', fade: boolean): MotionDocument;
export declare function createSwipeToDismiss(row: HTMLElement, options: WebSwipeToDismissOptions, host: ScrollHost): WebSwipeToDismiss;
//# sourceMappingURL=swipe-dismiss.d.ts.map