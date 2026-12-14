import { View } from '@nativescript/core';
import { type SpringValueOptions } from '../motion-value.js';
import { GestureSurface } from '../gestures/index.js';
import { type ScrollHandoffSource } from '../scroll-handoff.js';
import { type SheetChangeCause, type SheetSnap } from './geometry.js';
export { GestureSurface };
export type { SheetChangeCause, SheetSnap };
export interface BottomSheetOptions {
    /** A separate, focusable drag handle inside the panel; receives native accessibility actions. */
    handle: View;
    snap: readonly SheetSnap[];
    /** A descendant vertical ScrollView or a native scrollHandoff adapter. */
    scrollView?: ScrollHandoffSource;
    /** Measured content for the content snap; defaults to scrollView.content. */
    content?: View;
    /** A sibling behind the panel, filling the same one-cell GridLayout. */
    backdrop?: View;
    backdropOpacity?: number;
    /** Follow temporarily expands above the keyboard, then restores the selected snap. */
    keyboard?: 'follow' | 'none';
    /** Whether dragging, the backdrop, back and accessibility can dismiss. Defaults to true. */
    dismissible?: boolean;
    /**
     * On by default. On Android 14+, in an app whose manifest sets
     * `android:enableOnBackInvokedCallback="true"`, the system back gesture moves a dismissible
     * sheet toward its closed position before it commits. `distance` caps that travel in DIPs
     * and defaults to 56. `false` keeps back as a single dismissal.
     */
    predictiveBack?: boolean | {
        distance?: number;
    };
    /**
     * Overrides the host's safe-area insets, in DIPs. Core already lays the host's children
     * out inside its insets, so a top override only adds to that placement.
     */
    safeArea?: {
        top?: number;
        bottom?: number;
    };
    returnFocus?: View;
    spring?: Pick<SpringValueOptions, 'stiffness' | 'damping' | 'mass'>;
    /**
     * Spoken labels for the handle. Expand and Collapse appear only where a larger or smaller
     * stop exists; `value` formats the spoken value per stop, with `null` when closed, and
     * replaces the default, which is omitted for a single stop.
     */
    accessibility?: {
        label?: string;
        expand?: string;
        collapse?: string;
        dismiss?: string;
        value?: (point: SheetSnap | null) => string | undefined;
    };
    /** The selected snap, or `null` on a close request, with what caused the change. */
    onChange?: (point: SheetSnap | null, cause: SheetChangeCause) => void;
    /** Called after a close settles, with the cause of that close; interrupted closes do not dismiss. */
    onDismiss?: (cause: SheetChangeCause) => void;
    /**
     * Runs before back dismisses an open, dismissible sheet: as a predictive back gesture
     * commits, and for the back key or button. Return `false` to keep the sheet open; a
     * previewed panel then springs back to its snap. The sheet consumes that back either way.
     */
    onBack?: () => boolean | void;
}
export interface BottomSheet {
    readonly isOpen: boolean;
    readonly snapPoint: SheetSnap | null;
    readonly visibleHeight: number;
    readonly paused: boolean;
    readonly disposed: boolean;
    open(point?: SheetSnap): void;
    snapTo(point: SheetSnap): void;
    expand(): void;
    collapse(): void;
    dismiss(): void;
    remeasure(): void;
    pause(): void;
    play(): void;
    dispose(): void;
}
/** An in-page sheet, built from native gestures and live spring bindings. */
export declare function bottomSheet(panel: GestureSurface, options: BottomSheetOptions): BottomSheet;
//# sourceMappingURL=index.d.ts.map