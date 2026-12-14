import type { FrameScheduler } from './scheduler.js';
import { DerivedValueNode, NumericValue, type WebReadableValue } from './value.js';
import type { TransformProperty } from './properties.js';
import type { Point } from './curve.js';
import type { WebElementScrollRange } from './scroll-range.js';
export type WebScrollSource = Document | HTMLElement;
export interface WebScrollValueOptions {
    /** x grows from inline start (right in RTL); y grows from the top. */
    axis?: 'x' | 'y';
}
export interface WebScrollValue extends WebReadableValue {
    refresh(): void;
}
export type WebScrollKeyframes = Partial<Record<TransformProperty | 'scale', readonly number[]>>;
export interface WebScrollOptions extends WebScrollValueOptions {
    /** Numeric CSS-pixel offsets, or layout edges updated when the anchor/viewport changes. */
    range: readonly [number, number] | WebElementScrollRange;
    /** Force the shared scheduler to validate or select fallback explicitly. */
    execution?: 'auto' | 'scheduler';
    /** Optional strictly increasing normalized offsets, from 0 to 1. */
    times?: readonly number[];
}
export interface WebScrollLink {
    readonly execution: 'scroll-timeline' | 'scheduler' | 'released';
    refresh(): void;
    dispose(): void;
}
export declare function scrollAxis(options?: WebScrollValueOptions): "x" | "y";
/** Normalized CSS pixels. A fixed source/axis; replacement uses a new handle. */
export declare class ScrollValueNode extends NumericValue {
    readonly document: Document;
    readonly source: WebScrollSource;
    readonly axis: 'x' | 'y';
    readonly element: HTMLElement;
    private readonly view;
    private readonly resize;
    private readonly mutations;
    private readonly flowChanges;
    private rtl;
    private readonly observed;
    private listening;
    private maximum;
    private geometryDirty;
    private next;
    private lastChange;
    private readonly task;
    private readonly enqueue;
    private readonly invalidate;
    constructor(document: Document, source: WebScrollSource, axis: 'x' | 'y', scheduler: FrameScheduler, report: (error: unknown) => void, forget: () => void);
    private observeContent;
    private readOffset;
    private updateOffset;
    get(): number;
    getVelocity(): number;
    protected demandChanged(): void;
    refresh(): void;
    dispose(): void;
}
export declare function scrollPlan(frames: WebScrollKeyframes, options: WebScrollOptions, measured?: readonly [number, number]): {
    plans: Map<"x" | "y" | "opacity" | "rotate" | "scaleX" | "scaleY" | "rotateX" | "rotateY", {
        input: number[];
        output: number[];
        points: Point[];
    }>;
    range: readonly [any, any];
    native: boolean;
    axis: "x" | "y";
};
export declare class ScrollLinkedNode extends DerivedValueNode {
    readonly scroll: ScrollValueNode;
    readonly property: TransformProperty;
    range: readonly [number, number];
    readonly points: Point[];
    readonly native: boolean;
    private readonly reduced;
    constructor(scroll: ScrollValueNode, property: TransformProperty, range: readonly [number, number], points: Point[], native: boolean, input: readonly number[], output: readonly number[], reduced: () => boolean, report: (error: unknown) => void, forget: () => void);
    get spatiallyReduced(): boolean;
    setRange(range: readonly [number, number]): void;
    get(): number;
    getVelocity(): number;
}
/** Eligible one-source mappings share the existing ScrollTimeline backend. Algebra stays on the scheduler. */
export interface NativeScrollBinding {
    scroll: ScrollValueNode;
    range: readonly [number, number];
    points: Point[];
    property: TransformProperty;
    native: boolean;
    spatiallyReduced: boolean;
    get(): number;
}
export declare function nativeScrollBinding(source: NumericValue, property: string): NativeScrollBinding | undefined;
//# sourceMappingURL=scroll.d.ts.map