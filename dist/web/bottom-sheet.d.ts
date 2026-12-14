import { type SheetChangeCause, type SheetSnap } from '../core/sheet-geometry.js';
import type { SpringParams } from '../core/spring.js';
import { type WebInteraction, type Uses } from './interaction.js';
import type { PlatformHost } from './platform-host.js';
import { type sheetSetup } from './sheet-setup.js';
export type WebSheetSnap = SheetSnap;
/** `back` is Escape on the handle; browsers expose no system back gesture to a page. */
export type WebSheetChangeCause = SheetChangeCause;
export interface WebBottomSheetOptions {
    /** A positioned, clipped host containing the panel as a direct child. */
    host: HTMLElement;
    /** Focusable drag handle inside the panel; arrows/Home/End/Escape are supported. */
    handle: HTMLElement;
    snap: readonly SheetSnap[];
    scrollView?: HTMLElement;
    content?: HTMLElement;
    backdrop?: HTMLElement;
    backdropOpacity?: number;
    keyboard?: 'follow' | 'none';
    dismissible?: boolean;
    safeArea?: {
        top?: number;
        bottom?: number;
    };
    returnFocus?: HTMLElement;
    spring?: SpringParams;
    /** Names the handle. `accessibility.label` takes precedence. */
    label?: string;
    /**
     * Spoken text for the handle. `value` formats `aria-valuetext` per stop, with `null` when
     * closed, and replaces the default; returning `undefined` leaves the numeric height.
     */
    accessibility?: {
        label?: string;
        value?: (point: SheetSnap | null) => string | undefined;
    };
    /**
     * `gestures`, the default, follows pointers from script; `scroll` runs the sheet on
     * the browser's own scrolling, snap points and scroll timelines. `auto` picks
     * `scroll` where scroll-driven animations exist and the host holds only the panel
     * and backdrop.
     */
    execution?: 'auto' | 'scroll' | 'gestures';
    /** The selected snap, or `null` on a close request, with what caused the change. */
    onChange?: (point: SheetSnap | null, cause: WebSheetChangeCause) => void;
    /** Called after a close settles, with the cause of that close. */
    onDismiss?: (cause: WebSheetChangeCause) => void;
}
export interface WebBottomSheet extends WebInteraction {
    /** Whether the browser's scrolling or script-driven gestures move the panel. */
    readonly execution: 'scroll' | 'gestures';
    readonly isOpen: boolean;
    readonly snapPoint: SheetSnap | null;
    readonly visibleHeight: number;
    open(point?: SheetSnap): void;
    snapTo(point: SheetSnap): void;
    expand(): void;
    collapse(): void;
    dismiss(): void;
    remeasure(): void;
}
export declare function createGestureSheet(panel: HTMLElement, options: WebBottomSheetOptions, host: PlatformHost & Uses<'bindLayer' | 'gestures' | 'motionValue'>, setup: ReturnType<typeof sheetSetup>): WebBottomSheet;
//# sourceMappingURL=bottom-sheet.d.ts.map