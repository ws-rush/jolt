import { type View } from '@nativescript/core';
/** Core reports a view's safe-area insets in device pixels; the sheet works in DIPs. */
export declare function hostInsets(view: View): {
    top: number;
    bottom: number;
};
export declare function windowHeight(view: View): number;
export declare function captureFocus(panel: View, returnFocus?: View): () => void;
export declare function revealFocusedField(panel: View, scroll?: View): void;
export declare function dismissKeyboard(panel: View): void;
/** Add only our actions; preserve an application's existing native accessibility actions. */
export declare function sheetActions(handle: View, actions: readonly {
    label: string;
    run(): void;
}[]): () => void;
export interface SheetBackPreview {
    configure(distance: number, travel: number, spring: {
        stiffness: number;
        damping: number;
        mass: number;
    }, reduced: boolean, timeScale: number): void;
    active(value: boolean): void;
    suppress(): void;
    adopt(): void;
    reset(): void;
    dispose(): void;
}
/** Android 14+ only: undefined elsewhere, without the native plugin or a dispatcher owner. */
export declare function backPreview(panel: View, backdrop: View | undefined, onState: (state: 'started' | 'cancelled' | 'committed', offset: number) => void): SheetBackPreview | undefined;
//# sourceMappingURL=native.d.ts.map