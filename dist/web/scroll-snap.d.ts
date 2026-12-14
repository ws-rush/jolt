import { type ScrollBinding } from '../core/scroll-interaction.js';
export type ScrollRealm = Window & typeof globalThis;
/** Scroll snapping and `scrollend`: the browser moves the content itself. */
export declare function nativeScrollSnap(view: ScrollRealm): boolean;
/** Scroll timelines with ranges, which keep derived values off the main thread. */
export declare function scrollTimelines(view: ScrollRealm): boolean;
/** Logical scroll offsets from the start edge, so right-to-left content reads the same. */
export declare class ScrollAxis {
    readonly scroller: HTMLElement;
    readonly axis: 'x' | 'y';
    constructor(scroller: HTMLElement, axis: 'x' | 'y');
    get rtl(): boolean;
    get max(): number;
    get size(): number;
    read(): number;
    write(offset: number, behavior?: ScrollBehavior): void;
    /** Where an element starts along the axis, in scroll content coordinates. */
    start(element: Element): number;
    extent(element: Element): number;
}
/** Library-owned snap positions inside a scroll container, one per offset. */
export declare class SnapMarkers {
    private readonly axis;
    readonly root: HTMLElement;
    private nodes;
    constructor(axis: ScrollAxis, offsets: readonly number[]);
    /**
     * Browsers remember which marker the scroller rests on and return to it after layout
     * changes, so a marker that keeps its offset keeps its node.
     */
    update(offsets: readonly number[]): void;
    private offsetOf;
    indexOf(node: unknown): number;
    dispose(): void;
}
/**
 * Curves over a drag value, played by scroll offset: `offset = end - value`. On a
 * scroll timeline the compositor samples them; otherwise one frame per scroll event.
 */
export declare class ScrollBindings {
    private readonly view;
    private readonly axis;
    private readonly targets;
    private reduced;
    readonly execution: 'scroll-timeline' | 'scheduler';
    private animations;
    private styles;
    private frameRequest;
    private end;
    private length;
    private baselines;
    private readonly listener;
    constructor(view: ScrollRealm, axis: ScrollAxis, targets: ReadonlyMap<HTMLElement, readonly ScrollBinding[]>, reduced: boolean, timelines?: boolean);
    private active;
    /** Values from `end - length` to `end` map to offsets from `length` to 0. */
    update(end: number, length: number, reduced?: boolean): void;
    private paint;
    dispose(): void;
}
/**
 * Scrolls started from script. Browsers re-snap after snap geometry or overflow
 * changes, which cancels a smooth scroll begun in the same frame, so those wait a frame.
 * A smooth scroll in flight is always retargeted, since a scroll to where it already is
 * may not cancel it. One that ends or stalls short of its target without input on the
 * scroller resumes, and lands after two tries. Input hands the position back to the
 * user; while a scroll still waits for its frame, only input that moves the scroller
 * does. A waiting scroll can hold its origin against other scrolls, such as the browser
 * revealing a focused element. `resume` runs once the scroll is over, to restore
 * snapping that would otherwise override it.
 */
export declare class ProgramScroll {
    private axis;
    private landed;
    private timer;
    private frame;
    private target;
    private tries;
    private stray;
    private resume;
    private pending;
    private deferred;
    private listening;
    private origin;
    private hold;
    private touched;
    constructor(axis: ScrollAxis, landed: () => void);
    private get view();
    /** From the call until the scroll is over. */
    get active(): boolean;
    /** Snap points or overflow changed in this frame. `restart` waits the full two frames. */
    changed(restart?: boolean): void;
    /**
     * Returns false when the scroll already ended. With `hold`, a scroll waits two full
     * frames and the tasks queued before them, such as a browser's deferred reveal of a
     * newly focused element, and keeps the scroller where it was unless input moves it.
     */
    to(offset: number, behavior: 'smooth' | 'instant', resume?: () => void, hold?: boolean): boolean;
    /** Moves a scroll in progress to a new target, keeping what it restores. */
    retarget(offset: number): boolean;
    private start;
    /**
     * The index of the stop a settled scroll rests on. One the browser left between
     * stops, as input racing a snap change can, scrolls onto the nearest stop instead,
     * once per resting place so it never fights the browser, and returns undefined.
     */
    rest(offsets: readonly number[], behavior: 'smooth' | 'instant'): number | undefined;
    /**
     * Input takes the position back. A wheel or key scroll keeps the resume until it
     * settles, because changing snapping under the browser's own scroll cancels it.
     */
    private input;
    private yield;
    /** A scroll before a waiting scroll starts: the user's, or one to undo. */
    private moved;
    private defer;
    private listen;
    /**
     * The browser reported the end of a scroll. Returns false while this scroll is still
     * on its way.
     */
    ended(): boolean;
    /** Stops tracking without restoring what the scroll was given to restore. */
    halt(): void;
    finish(): void;
    dispose(): void;
}
/**
 * State from the browser's own scrolling: the snap target where `scrollsnapchange`
 * exists, and the settled offset on `scrollend`. Nothing runs while content moves.
 */
export declare function observeSnaps(scroller: HTMLElement, callbacks: {
    change?(target: Element): void;
    end(): void;
}): () => void;
/**
 * Mice and pens do not scroll by dragging, so their drags move the offset from script.
 * Touch, wheels and trackpads stay with the browser. `release` receives the offset and
 * its velocity, in offset units per second.
 */
export declare function mouseScrolling(surface: HTMLElement, axis: ScrollAxis, options: {
    accepts(event: PointerEvent): boolean;
    begin(): void;
    release(offset: number, velocity: number): void;
    /** Applies a layout change the observers have not reported yet, before a release. */
    measure?(): void;
    threshold?: number;
}): {
    readonly active: boolean;
    /**
     * Moves a drag in progress with the content, after a layout change. Its release
     * velocity starts again from there.
     */
    shift(delta: number): void;
    dispose(): void;
};
//# sourceMappingURL=scroll-snap.d.ts.map