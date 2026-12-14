import { type View } from '@nativescript/core';
export interface PointerInput {
    refresh(): void;
    dispose(): void;
}
export type PointerChange = (x: number, y: number, width: number, height: number, active: boolean) => void;
/** Observational input only. Each delivered hover event crosses into JavaScript. */
export declare function pointerInput(view: View, change: PointerChange): PointerInput | undefined;
//# sourceMappingURL=pointer-input.d.ts.map