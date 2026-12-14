import { type ReorderKey, type ReorderMove } from '../core/reorder.js';
import { type InteractionHost, type WebInteraction, type Uses } from './interaction.js';
export type WebReorderCancelReason = 'cancelled' | 'unchanged' | 'data-changed' | 'removed' | 'unloaded' | 'disposed' | 'disabled' | 'geometry-changed';
export interface WebReorderItem<K extends ReorderKey = ReorderKey> {
    key: K;
    target: HTMLElement;
}
export interface WebReorderOptions<K extends ReorderKey = ReorderKey> {
    items: () => readonly WebReorderItem<K>[];
    /** Vertical windowed list. Geometry is measured in scroll-content CSS pixels. */
    virtual?: {
        keys(): readonly K[];
        /** Start of the logical row, including inter-row spacing before it. */
        offsetAt(index: number): number;
        /** Logical row beneath an offset, clamped to the data range. */
        indexAt(offset: number): number;
        /** Keep this keyed DOM row mounted at its original slot until release. */
        retain(key: K): () => void;
    };
    handle?: string | ((row: HTMLElement) => HTMLElement | undefined);
    axis?: 'x' | 'y';
    /** Uniform cells in a vertically scrolling grid, in DOM order. */
    layout?: 'linear' | 'grid';
    scrollContainer?: HTMLElement;
    onCommit: (move: ReorderMove<K>) => void;
    onStart?: (key: K) => void;
    onCancel?: (event: {
        key: K;
        reason: WebReorderCancelReason;
    }) => void;
    longPress?: number;
    edge?: {
        size?: number;
        speed?: number;
    };
    accessibility?: {
        label?: (key: K) => string;
        announcement?: (key: K, position: number, total: number, phase: 'picked-up' | 'moved' | 'dropped' | 'cancelled') => string;
    };
}
export interface WebReorder<K extends ReorderKey = ReorderKey> extends WebInteraction {
    readonly activeKey: K | undefined;
    move(key: K, beforeKey: K | null): boolean;
    moveTo(key: K, index: number): boolean;
    moveUp(key: K): boolean;
    moveDown(key: K): boolean;
    refresh(): void;
}
export declare function createReorder<K extends ReorderKey>(container: HTMLElement, options: WebReorderOptions<K>, host: InteractionHost & Uses<'animateLayout' | 'bindLayer' | 'motionValue'>): WebReorder<K>;
//# sourceMappingURL=reorder.d.ts.map