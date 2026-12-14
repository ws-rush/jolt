import { LayoutBase, ScrollView, View } from '@nativescript/core';
import type { ReorderAdapter, ReorderKey, ReorderOptions } from './types.js';
export interface RealizedReorderItem<K extends ReorderKey = ReorderKey> {
    key: K;
    target: View;
    handle?: View;
}
export interface RealizedReorderOptions<K extends ReorderKey = ReorderKey> extends Omit<ReorderOptions<RealizedReorderItem<K>, K>, 'key' | 'handle'> {
    items(): readonly RealizedReorderItem<K>[];
    /** Defaults to the closest Core ScrollView ancestor. */
    scroll?: ScrollView;
    /** Defaults to the ScrollView orientation. */
    axis?: 'x' | 'y';
    /** Logical item order on the horizontal axis; does not change application layout. */
    direction?: 'ltr' | 'rtl';
}
export declare function realizedRowsAdapter<K extends ReorderKey>(container: LayoutBase, options: Pick<RealizedReorderOptions<K>, 'items' | 'scroll' | 'axis' | 'direction'>): ReorderAdapter<RealizedReorderItem<K>>;
//# sourceMappingURL=realized.d.ts.map