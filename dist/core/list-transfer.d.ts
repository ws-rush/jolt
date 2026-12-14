import { type ReorderKey } from './reorder.js';
import type { DropOptions } from './drop.js';
export interface ListTransferMove<K extends ReorderKey> {
    key: K;
    fromIndex: number;
    toIndex: number;
    beforeKey: K | null;
}
/** Scrolling and frame scheduling belong to the destination viewport. Coordinates and deltas use DIPs or CSS pixels. */
export interface TransferScrollPort {
    viewport(): {
        top: number;
        bottom: number;
    } | undefined;
    scrollBy(delta: number): boolean;
    frame(tick: () => void): () => void;
    now(): number;
}
/** Pass the returned options to the platform's dropZones for each draggable row.
 * Both arrays are application-owned. Row centers use the same window coordinates
 * as dropZones (DIPs or CSS pixels). Include only currently realized destination rows.
 */
export declare function listTransferOptions<T, K extends ReorderKey>(options: {
    key: K;
    target: T;
    sourceKeys(): readonly K[];
    targetKeys(): readonly K[];
    centers(): readonly {
        key: K;
        center: number;
    }[];
    axis?: 'x' | 'y';
    reverse?: boolean;
    edgeScroll?: TransferScrollPort;
    revision?(): unknown;
    accept?(move: ListTransferMove<K>): boolean;
    preview?(move: ListTransferMove<K> | undefined): void;
    commit(move: ListTransferMove<K>): void;
}): DropOptions<T>;
//# sourceMappingURL=list-transfer.d.ts.map