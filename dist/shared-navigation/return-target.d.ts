import { type SharedReturnSignal } from './return-signal.js';
import { type ListView, type Page, type View } from '@nativescript/core';
export interface SharedReturnContext {
    readonly key: string;
    readonly tag: string;
    readonly page: Page;
    readonly signal: SharedReturnSignal;
}
export interface SharedReturnTarget {
    /** Stable item identity, independent of its current list position or native cell. */
    key: string;
    resolve(context: SharedReturnContext): View | undefined | null | Promise<View | undefined | null>;
    /** Includes realization, scrolling and final layout. Default 1500 ms; maximum 5000. */
    timeout?: number;
    /** Accessible fallback when the original item was deleted. Must belong to the returned page. */
    fallbackFocus?: (page: Page) => View | undefined;
}
export type ReturnResolution = {
    view?: View;
    reason?: string;
};
export declare function validateReturnTarget(target: SharedReturnTarget | undefined): void;
export declare function afterReturnLayout(view: View, signal: SharedReturnSignal): Promise<void>;
export declare function resolveReturnTarget(target: SharedReturnTarget, tag: string, page: Page, signal: SharedReturnSignal): Promise<ReturnResolution>;
/** Resolve a Core ListView cell after scrolling by the current key, never a saved native view/index. */
export declare function resolveListTarget(context: SharedReturnContext, options: {
    list: ListView;
    indexOf(key: string): number;
    viewForKey(key: string): View | undefined;
}): Promise<View | undefined>;
/** Keep reader auto-focus from scrolling a recycled destination during its flight. */
export declare function suppressReturnAccessibility(page: Page): () => void;
export declare function focusReturnTarget(page: Page, view: View | undefined): void;
//# sourceMappingURL=return-target.d.ts.map