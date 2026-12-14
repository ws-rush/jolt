import { type ShapePath } from './shape-path.js';
export type DrawingItem = {
    id: string;
    style: string;
} & ({
    kind: 'circle';
    cx: number;
    cy: number;
    radius: number;
} | {
    kind: 'rect';
    x: number;
    y: number;
    width: number;
    height: number;
} | {
    kind: 'path';
    d: string;
});
export interface DrawingStyle {
    fill?: string;
    stroke?: string;
    strokeWidth?: number;
    lineCap?: 'butt' | 'round' | 'square';
    lineJoin?: 'miter' | 'round' | 'bevel';
    fillRule?: 'nonzero' | 'evenodd';
}
export interface DrawingValues {
    items?: readonly DrawingItem[];
    styles?: Readonly<Record<string, DrawingStyle>>;
}
export interface DrawingOptions extends DrawingValues {
    viewBox: readonly [number, number, number, number];
    items: readonly DrawingItem[];
    styles: Readonly<Record<string, DrawingStyle>>;
}
export interface DrawingSnapshot {
    items: number;
    styles: number;
    commands: number;
    components: number;
    /** Numeric geometry payload only; excludes runtime objects and renderer storage. */
    geometryBytes: number;
    attached: boolean;
}
export interface Drawing {
    readonly disposed: boolean;
    readonly suspended: boolean;
    /** Validate the whole next drawing before replacing items and/or shared styles. */
    set(values: DrawingValues): void;
    /** Replace existing items by stable id, preserving their order. */
    update(items: readonly DrawingItem[]): void;
    snapshot(): DrawingSnapshot;
    /** Retain the drawing; defer writes until resume. Whole-host motion is owned separately. */
    suspend(): void;
    resume(): void;
    dispose(): void;
}
export declare const drawingLimits: Readonly<{
    items: 1024;
    styles: 64;
    commands: 8192;
    components: 65536;
    payloadBytes: 2097152;
}>;
export interface PreparedItem {
    id: string;
    style: string;
    path: ShapePath;
    source: DrawingItem;
    signature: string;
}
export interface PreparedStyle {
    id: string;
    fill: number;
    stroke: number;
    width: number;
    cap: string;
    join: string;
    rule: string;
}
export interface DrawingState {
    viewBox: readonly number[];
    items: PreparedItem[];
    styles: PreparedStyle[];
    sourceStyles: Record<string, DrawingStyle>;
    commands: number;
    components: number;
}
export declare function prepareDrawing(input: DrawingOptions, color: (value: string) => number, previous?: DrawingState): DrawingState;
export declare function drawingUpdate(state: DrawingState, values: DrawingValues, color: (value: string) => number): DrawingState;
export declare function drawingPatch(state: DrawingState, items: readonly DrawingItem[], color: (value: string) => number): DrawingState;
export declare function drawingProgram(state: DrawingState, previous?: DrawingState, points?: number[]): string;
export declare function drawingSnapshot(state: DrawingState, attached: boolean): DrawingSnapshot;
//# sourceMappingURL=drawing.d.ts.map