import type { Target } from '../types.js';
import { type Drawing, type DrawingOptions } from '../core/drawing.js';
export type { Drawing, DrawingOptions, DrawingValues, DrawingItem, DrawingStyle, DrawingSnapshot, } from '../core/drawing.js';
export { drawingLimits } from '../core/drawing.js';
/** Retained, ordered geometry on one native surface. Item updates are immediate,
 * not sampled animations; animate the host for whole-surface motion. */
export declare function drawBatch(target: Target, options: DrawingOptions): Drawing;
//# sourceMappingURL=drawing.d.ts.map