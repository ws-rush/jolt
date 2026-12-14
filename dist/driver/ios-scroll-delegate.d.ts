import type { View } from '@nativescript/core';
/** Preserve Core's lazy scroll listener attach/detach without adding a JS scroll observer. */
export declare function retainScrollDelegate(scroll: View, refresh: () => void): () => void;
//# sourceMappingURL=ios-scroll-delegate.d.ts.map