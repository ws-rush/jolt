import { ListView, type View, type ItemsSource } from '@nativescript/core';
import type { ReorderAdapter } from './types.js';
/** Flat Core ListView only. Sectioned lists and plugin collection views need another adapter. */
export declare function coreListAdapter<T>(list: ListView): ReorderAdapter<T>;
/** Native input is shared; each widget supplies geometry validation and post-commit reveal. */
export interface RecycledListView extends View {
    items: unknown[] | ItemsSource;
    refresh(): void;
    scrollToIndex(index: number): void;
    isItemAtIndexVisible(index: number): boolean;
}
export declare function recycledListAdapter<T>(list: RecycledListView, port: {
    validate(): void;
    reveal?(index: number): void;
    claim?(): () => void;
    geometry?(): {
        horizontal: boolean;
        grid: boolean;
    };
    collection?: boolean;
}): ReorderAdapter<T>;
//# sourceMappingURL=list-view.d.ts.map