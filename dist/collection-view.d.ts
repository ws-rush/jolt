import { View } from '@nativescript/core';
import type { NativeListAdapter } from './list-adapter.js';
import type { ReorderAdapter } from './reorder/types.js';
/** Ready adapter for keyed structural mutations; all application changes go through listChanges.update. */
export declare function collectionViewListAdapter<T>(target: View): NativeListAdapter<T>;
/** Uses the existing native reorder session; Android keeps the list inside a ReorderSurface. */
export declare function collectionViewReorderAdapter<T>(target: View): ReorderAdapter<T>;
//# sourceMappingURL=collection-view.d.ts.map