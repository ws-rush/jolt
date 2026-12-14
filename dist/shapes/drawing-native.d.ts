import { type View } from '@nativescript/core';
export interface DrawingPainter {
    readonly compact?: boolean;
    apply(program: string, points?: readonly number[]): void;
    resize(): void;
    dispose(): void;
}
export type DrawingFactory = (view: View) => DrawingPainter;
export declare function setDrawingFactory(factory: DrawingFactory | undefined): void;
export declare function createDrawing(view: View): DrawingPainter;
//# sourceMappingURL=drawing-native.d.ts.map