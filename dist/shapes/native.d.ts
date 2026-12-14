import { type View } from '@nativescript/core';
import type { Track } from '../track.js';
import type { ShapeFrame, ShapeStyle } from './types.js';
export interface ShapePainter {
    paint(frame: ShapeFrame): void;
    read(): ShapeFrame;
    play(from: ShapeFrame, to: ShapeFrame, track: Track): void;
    control(time: number, paused: boolean): void;
    resize(): void;
    animations(): number;
    bounds(): number[];
    dispose(): void;
}
export type ShapeFactory = (view: View, style: ShapeStyle, frame: ShapeFrame) => ShapePainter;
/** Internal injection for lifecycle tests. */
export declare function setShapeFactory(value: ShapeFactory | undefined): void;
export declare const createShape: ShapeFactory;
//# sourceMappingURL=native.d.ts.map