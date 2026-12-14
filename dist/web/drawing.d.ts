import { type Drawing, type DrawingOptions } from '../core/drawing.js';
import { type EffectHost } from './effect.js';
export interface WebDrawingOptions extends DrawingOptions {
    /** Keep the SVG and defer updates while detached; dispose explicitly on unmount. */
    unload?: 'stop' | 'pause';
}
/** Ordered SVG paths preserve per-item fill/stroke and alpha compositing. */
export declare function createDrawing(target: HTMLElement, options: WebDrawingOptions, host: EffectHost): Drawing;
//# sourceMappingURL=drawing.d.ts.map