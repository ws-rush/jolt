import type { AnimateOptions, Keyframes, SpringName } from './types.js';
import { type ViewportHost, type WebViewportOptions } from './viewport.js';
import type { WebAnimation } from './public.js';
export type WebItemKey = string | number | object;
export interface WebItem {
    key: WebItemKey;
    target: HTMLElement;
}
export type WebItemsOptions = AnimateOptions & Pick<WebViewportOptions, 'once' | 'root' | 'rootMargin' | 'threshold' | 'disabled'>;
export interface WebItemsAnimation {
    readonly disposed: boolean;
    readonly suspended: boolean;
    readonly pending: number;
    readonly completed: number;
    update(items: readonly WebItem[]): void;
    /** Clear once history (all keys by default); live rows become eligible again. */
    forget(key?: WebItemKey): void;
    refresh(): void;
    suspend(): void;
    resume(): void;
    dispose(): void;
}
export interface ItemsHost extends Omit<ViewportHost, 'play'> {
    assert(): void;
    prepare(targets: readonly HTMLElement[], animation: Keyframes | string, transition?: AnimateOptions | SpringName): (index: number, settle: boolean) => WebAnimation;
}
export declare function createItemsAnimation(input: readonly WebItem[], animation: Keyframes | string, options: WebItemsOptions | SpringName, host: ItemsHost): WebItemsAnimation;
//# sourceMappingURL=items.d.ts.map