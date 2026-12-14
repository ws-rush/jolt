export interface DropRect {
    readonly x: number;
    readonly y: number;
    readonly width: number;
    readonly height: number;
}
export interface DropEvent<T> {
    readonly id: string;
    readonly source: T;
    readonly target: T;
    readonly method: 'drag' | 'request';
}
export interface DropMoveEvent<T> {
    /** The hovered target after this move's hit test. */
    readonly id: string | undefined;
    readonly source: T;
    /** The source's current visual bounds, in the same coordinates as the targets. */
    readonly bounds: DropRect;
    readonly method: 'drag';
}
export interface DropPadding {
    readonly top?: number;
    readonly right?: number;
    readonly bottom?: number;
    readonly left?: number;
}
export type DropEffect = (() => void) | {
    dispose(): void;
} | {
    stop(): void;
};
export interface DropTarget<T> {
    readonly id: string;
    readonly target: T;
    /** Larger values win; declaration order resolves ties. */
    readonly priority?: number;
    /** Synchronous acceptance, evaluated again at the final release. */
    readonly accept?: (event: DropEvent<T>, bounds?: DropRect) => boolean;
    /** Extra hit area outside the visual bounds: one value or per edge, 0–1,000. */
    readonly padding?: number | DropPadding;
}
export interface DropOptions<T> {
    readonly targets: readonly DropTarget<T>[];
    /** Axis-aligned visual bounds; overlap requires positive intersection area. */
    onStart?: () => void;
    onCancel?: () => void;
    hitTest?: 'center' | 'overlap';
    /** Every drag move, after hit testing; never after cancellation or disposal. */
    onMove?: (event: DropMoveEvent<T>) => void;
    onEnter?: (event: DropEvent<T>) => void;
    onLeave?: (event: DropEvent<T>) => void;
    onDrop?: (event: DropEvent<T>) => DropEffect | void;
    onReject?: (event: DropEvent<T> | undefined) => void;
}
export interface DropZones {
    readonly hovered: string | undefined;
    readonly accepted: string | undefined;
    readonly dragging: boolean;
    readonly paused: boolean;
    readonly disposed: boolean;
    /** Accessible button/keyboard alternative. No geometric hit is required. */
    request(id: string): boolean;
    /** Recheck geometry/availability after an application layout change. */
    refresh(): void;
    cancel(): void;
    pause(): void;
    play(): void;
    dispose(): void;
}
export interface DropHost<T> {
    bounds(target: T): DropRect | undefined;
    enabled(): boolean;
    cancelDrag(): void;
    error?(error: unknown): void;
    /** The source's current drag translation, to tell layout changes from movement. */
    translation?(): {
        readonly x: number;
        readonly y: number;
    };
    /** Offset the drag translation so the source stays under the pointer. */
    shift?(x: number, y: number): void;
}
export declare const MAX_DROP_PADDING = 1000;
export declare function dropPadding(padding: number | DropPadding | undefined): {
    top: number;
    right: number;
    bottom: number;
    left: number;
};
/** Padding extends the target before either policy; an empty target never hits. */
export declare function dropHits(source: DropRect, target: DropRect, policy: 'center' | 'overlap', padding?: number | DropPadding): boolean;
/** Shared selection/ownership policy; input and geometry belong to each adapter. */
export declare function createDropPolicy<T>(source: T, options: DropOptions<T>, host: DropHost<T>): {
    handle: DropZones;
    begin: () => void;
    move: () => void;
    release: () => boolean;
};
//# sourceMappingURL=drop.d.ts.map