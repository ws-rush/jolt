import { ScrollView, View } from '@nativescript/core';
/** A native scroller port. Its adapter owns offset, limits, delta consumption and release velocity. */
export interface ScrollHandoffAdapter {
    readonly view: View;
    readonly axis: 'x' | 'y';
}
export type ScrollHandoffSource = ScrollView | ScrollHandoffAdapter;
/** Core lists, Core ScrollView and regular community CollectionView layouts use the same native port. */
export declare function scrollHandoff(view: View, options?: {
    axis?: 'x' | 'y';
}): ScrollHandoffAdapter;
export declare function handoffSource(source?: ScrollHandoffSource): ScrollHandoffAdapter | undefined;
//# sourceMappingURL=scroll-handoff.d.ts.map