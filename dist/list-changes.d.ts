import { type NativeListAdapter } from './list-adapter.js';
export type { NativeListAdapter } from './list-adapter.js';
import { type ListChanges, type ListChangesOptions as CommonOptions } from './core/list-changes.js';
import type { ReorderKey } from './core/reorder.js';
import { type SpringName } from './transition.js';
import type { LayoutOptions } from './layout.js';
import type { Target } from './types.js';
export type { ListChanges } from './core/list-changes.js';
export interface ListChangesOptions<T, K extends ReorderKey = ReorderKey> extends CommonOptions<T, K> {
    /** Explicit plugin adapter; Core ListView retains its built-in implementation. */
    adapter?: NativeListAdapter<T>;
    /** Set a fixed height in DIPs, request measured rows with 'auto', or keep the list's existing sizing. */
    rowHeight?: number | 'auto';
    move?: SpringName | Omit<LayoutOptions, 'enter' | 'exit' | 'size' | 'maxSnapshotPixels'>;
}
/** Flat Core ListView with fixed or measured rows. All data commits must go through update(). */
export declare function listChanges<T, K extends ReorderKey = ReorderKey>(target: Target, options: ListChangesOptions<T, K>): ListChanges<T>;
//# sourceMappingURL=list-changes.d.ts.map