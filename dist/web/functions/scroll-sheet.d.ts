import type { WebBottomSheet, WebBottomSheetOptions } from '../bottom-sheet.js';
import type { WebMotion } from '../context.js';
/**
 * The sheet on the browser's own scrolling alone, without the gesture engine. It runs on
 * the core unless another feature already attached the engine.
 */
export declare function bottomSheet(motion: WebMotion, target: HTMLElement, options: WebBottomSheetOptions & {
    execution?: 'scroll';
}): WebBottomSheet & {
    readonly execution: 'scroll';
};
//# sourceMappingURL=scroll-sheet.d.ts.map