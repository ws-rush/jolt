export type ReorderKey = string | number;
export interface ReorderMove<K extends ReorderKey = ReorderKey> {
    key: K;
    beforeKey: K | null;
    fromIndex: number;
    toIndex: number;
}
export declare function itemKeys<T, K extends ReorderKey>(items: readonly T[], key: (item: T) => K): K[];
export declare function sameKeys<K>(a: readonly K[], b: readonly K[]): boolean;
/** toIndex is the final position, after removing the dragged item. */
export declare function moveAt<K extends ReorderKey>(keys: readonly K[], fromIndex: number, toIndex: number): ReorderMove<K> | undefined;
/** Destination in a measured, realized layout. The caller supplies the dragged row's center. */
export declare function reorderDestination(rows: readonly {
    start: number;
    size: number;
}[], from: number, center: number): number | undefined;
//# sourceMappingURL=reorder.d.ts.map