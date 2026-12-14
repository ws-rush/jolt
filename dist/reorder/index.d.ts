import { ListView, LayoutBase } from '@nativescript/core';
import { realizedRowsAdapter, type RealizedReorderOptions } from './realized.js';
import { coreListAdapter } from './list-view.js';
import type { Reorder, ReorderAdapter, ReorderKey, ReorderOptions } from './types.js';
export { coreListAdapter };
export { collectionViewReorderAdapter } from '../collection-view.js';
export { realizedRowsAdapter };
export type { RealizedReorderOptions, RealizedReorderItem } from './realized.js';
export { ReorderHandle } from './handle.js';
export { ReorderSurface } from './surface.js';
export type * from './types.js';
/** Reorder a flat, vertical Core ListView, or an explicitly supported adapter. */
export declare function reorder<T, K extends ReorderKey = ReorderKey>(source: ListView | ReorderAdapter<T>, options: ReorderOptions<T, K>): Reorder<K>;
export declare function reorder<K extends ReorderKey = ReorderKey>(source: LayoutBase, options: RealizedReorderOptions<K>): Reorder<K>;
//# sourceMappingURL=index.d.ts.map