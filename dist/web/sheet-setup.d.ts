import { type SheetChangeCause, type SheetSnap } from '../core/sheet-geometry.js';
import { type EffectHost } from './effect.js';
import type { WebBottomSheetOptions } from './bottom-sheet.js';
/** Validation and settings shared by the gesture and scroll executions. */
export declare function sheetSetup(panel: HTMLElement, options: WebBottomSheetOptions, host: Pick<EffectHost, 'document'>): {
    view: import("./effect.js").Realm;
    snaps: SheetSnap[];
    opacity: number;
    safeTop: number;
    safeBottom: number;
    labels: {
        label?: string;
        value?: (point: SheetSnap | null) => string | undefined;
    } | undefined;
    label: string;
};
/** Spoken handle value for the selected stop, cached until the stop changes. */
export declare function sheetValueText(labels: WebBottomSheetOptions['accessibility'], error: (error: unknown) => void): {
    reset: () => undefined;
    text(point: SheetSnap | null): string | undefined;
};
/** Arrow keys, Home, End and Escape on the handle. */
export declare function sheetKey(event: KeyboardEvent, actions: {
    expand(cause: SheetChangeCause): void;
    collapse(cause: SheetChangeCause): void;
    first(): void;
    last(): void;
    dismiss(cause: SheetChangeCause): void;
}): void;
//# sourceMappingURL=sheet-setup.d.ts.map