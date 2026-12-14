export { drawBatch, drawingLimits } from './drawing.js';
export type { Drawing, DrawingOptions, DrawingValues, DrawingItem, DrawingStyle, DrawingSnapshot, } from './drawing.js';
import type { Target } from '../types.js';
import { type Shape, type ShapeOptions } from './types.js';
export type { Shape, ShapeValues, ShapeOptions } from './types.js';
/** Draw an owned native vector surface over a view. Attaches once the view is loaded. */
export declare function shape(target: Target, options: ShapeOptions): Shape;
//# sourceMappingURL=index.d.ts.map