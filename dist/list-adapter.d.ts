import { View } from '@nativescript/core';
import { type ListChanges } from './core/list-changes.js';
import type { ReorderKey } from './core/reorder.js';
import type { ListChangesOptions } from './list-changes.js';
export interface NativeListAdapter<T> {
    readonly view: View;
    items(): readonly T[];
    render(items: readonly T[]): void;
    rows(): readonly {
        item: T;
        target: View;
    }[];
    layout(callback: () => void): () => void;
    anchor<K extends ReorderKey>(keys: readonly K[]): (next: readonly K[]) => void;
    /** Runs synchronously before new content is bound to an old target. */
    observeRecycling(recycle: (target: View) => void): () => void;
    /** Optional native animation ownership; released when this controller is disposed. */
    claim?(): () => void;
}
export declare function adapterListChanges<T, K extends ReorderKey>(view: View, options: ListChangesOptions<T, K>, adapter: NativeListAdapter<T>): ListChanges<T>;
//# sourceMappingURL=list-adapter.d.ts.map