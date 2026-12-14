import type { View } from '@nativescript/core';
/** Core treats alpha 0 as 1. Repair its model layer after background redraws,
 * not on animation frames. The wrapper belongs only to this view and is
 * removed when the shadow color changes. */
export declare function preserveZeroShadow(view: View): void;
//# sourceMappingURL=ios-shadow.d.ts.map