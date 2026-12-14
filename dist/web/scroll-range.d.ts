import type { FrameScheduler } from './scheduler.js';
import type { WebScrollSource } from './scroll.js';
export type WebScrollEdge = 'start' | 'center' | 'end';
/** Element edge followed by viewport edge, in the selected axis's reading direction. */
export type WebScrollAlignment = `${WebScrollEdge} ${WebScrollEdge}`;
export interface WebElementScrollRange {
    element: HTMLElement;
    /** Defaults to 'start end': the element starts entering the viewport. */
    start?: WebScrollAlignment;
    /** Defaults to 'end start': the element finishes leaving the viewport. */
    end?: WebScrollAlignment;
}
export declare function alignment(value: string): [number, number];
/** Event-driven layout tracking. It never polls a settled page or replaces a binding. */
export declare class ElementScrollRange {
    private readonly document;
    private readonly source;
    private readonly axis;
    private readonly scheduler;
    private readonly view;
    private readonly viewport;
    private readonly start;
    private readonly end;
    private readonly element;
    private ended;
    private resize?;
    private mutations?;
    private observed;
    private queued?;
    private readonly task;
    private readonly invalidate;
    constructor(document: Document, source: WebScrollSource, axis: 'x' | 'y', options: WebElementScrollRange, scheduler: FrameScheduler);
    measure(): readonly [number, number];
    observe(changed: (range: readonly [number, number]) => void, failed: (error: unknown) => void): void;
    private watchBoxes;
    dispose(): void;
}
//# sourceMappingURL=scroll-range.d.ts.map