import { type View } from '@nativescript/core';
/** Preserve semantic row identity, including a descendant path, across native cell recycling. */
export declare function captureListFocus<K>(list: View, rows: readonly {
    key: K;
    target: View;
}[]): ((next: readonly {
    key: K;
    target: View;
}[]) => void) & {
    accessibility: boolean;
    isCurrent: () => boolean;
};
/** iOS updates its accessibility cache while recycled rows move. Restore once
 * after motion settles, and carry the original key through superseding updates
 * while the reader still points at the same recycled native element. */
export declare function listFocusAfterMotion<K>(list: View, rows: () => readonly {
    key: K;
    target: View;
}[]): {
    capture(): () => void;
    dispose(): void;
};
//# sourceMappingURL=list-focus.d.ts.map