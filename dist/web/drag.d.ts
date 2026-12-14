import type { FrameScheduler } from './scheduler.js';
import { type WebMotionValue } from './value.js';
import { type DragCurve } from '../core/drag-physics.js';
import type { Plan } from './plan.js';
import type { PlaybackAnimation } from './types.js';
import type { SpringParams } from '../core/spring.js';
export interface WebDragOptions {
    axis?: 'x' | 'y' | 'both';
    /** Bounds constrain direct dragging and snap destinations; springs may overshoot. */
    bounds?: {
        left?: number;
        right?: number;
        top?: number;
        bottom?: number;
    };
    /** Per-axis snap positions; omitted axes return to the position at attachment. */
    snap?: readonly number[] | {
        x?: readonly number[];
        y?: readonly number[];
    };
    spring?: SpringParams;
    disabled?: boolean;
    /** Existing spring-return behavior is retained; decay uses the native drag solver. */
    release?: 'spring' | 'decay';
    friction?: number;
    rubberband?: boolean;
    /** Drive a borrowed numeric value instead of the input element's translation. */
    value?: WebMotionValue;
    /** Element inside the dragged element that alone starts the drag; it may be a button. */
    handle?: HTMLElement;
    /** Admit button/link press descendants after movement slop; editable controls remain excluded. */
    dragFromPress?: boolean;
    /**
     * Shows the element where the browser predicts the pointer is heading
     * (`getPredictedEvents()`), where available. Events, release velocity and snapping
     * keep using real pointer events. Defaults to false.
     */
    predict?: boolean;
    onStart?: (event: WebDragEvent) => void;
    onMove?: (event: WebDragEvent) => void;
    onRelease?: (event: WebDragRelease) => void;
    onCancel?: (event: WebDragEvent) => void;
    onSettle?: (event: WebDragEvent) => void;
}
export interface WebDragEvent {
    x: number;
    y: number;
    velocity: DragPoint;
}
export interface WebDragRelease extends WebDragEvent {
    target: DragPoint;
    animation: NonNullable<WebDrag['animation']>;
}
export interface WebDrag {
    readonly dragging: boolean;
    readonly settling: boolean;
    readonly paused: boolean;
    readonly disposed: boolean;
    readonly position: DragPoint;
    readonly animation?: PlaybackAnimation & {
        readonly ready: Promise<void>;
    };
    update(state: {
        disabled: boolean;
    }): void;
    /** Freeze owned translation at the current input, with no snap. */
    cancel(): void;
    pause(): void;
    play(): void;
    dispose(): void;
}
export type DragPoint = {
    x: number;
    y: number;
};
export interface DragHost {
    scheduler: FrameScheduler;
    error(error: unknown): void;
    read(): DragPoint;
    begin(contactTime: number, contact?: PointerEvent): void;
    owns(): boolean;
    write(point: DragPoint, velocity: DragPoint): void;
    release(point: DragPoint, velocity: DragPoint): NonNullable<WebDrag['animation']>;
    cancel(): void;
    dispose(): void;
    validate(): void;
}
export declare function dragOptions(options: WebDragOptions): {
    axis: "both" | "x" | "y";
    bounds: {
        left?: number;
        right?: number;
        top?: number;
        bottom?: number;
    };
    snap: {
        x?: readonly number[];
        y?: readonly number[];
    };
    friction: number;
    spring: {
        stiffness?: number;
        damping?: number;
        mass?: number;
        bounce?: number;
        duration?: number;
    };
    disabled?: boolean;
    /** Existing spring-return behavior is retained; decay uses the native drag solver. */
    release?: "spring" | "decay";
    rubberband?: boolean;
    /** Drive a borrowed numeric value instead of the input element's translation. */
    value?: WebMotionValue;
    /** Element inside the dragged element that alone starts the drag; it may be a button. */
    handle?: HTMLElement;
    /** Admit button/link press descendants after movement slop; editable controls remain excluded. */
    dragFromPress?: boolean;
    /**
     * Shows the element where the browser predicts the pointer is heading
     * (`getPredictedEvents()`), where available. Events, release velocity and snapping
     * keep using real pointer events. Defaults to false.
     */
    predict?: boolean;
    onStart?: (event: WebDragEvent) => void;
    onMove?: (event: WebDragEvent) => void;
    onRelease?: (event: WebDragRelease) => void;
    onCancel?: (event: WebDragEvent) => void;
    onSettle?: (event: WebDragEvent) => void;
};
export declare function dragCurve(config: ReturnType<typeof dragOptions>, axis: 'x' | 'y', velocity: number): DragCurve;
export declare function dragPlans(config: ReturnType<typeof dragOptions>, velocity: DragPoint): Plan[];
/** Internal adapter hook: offset an active contact without moving it under the pointer. */
export declare function shiftDrag(drag: WebDrag, delta: DragPoint): void;
/** Internal adapter hook: inspect the final input before release motion changes values. */
export declare function beforeDragRelease(drag: WebDrag, callback: (moved: boolean) => void): void;
export declare function createDrag(target: HTMLElement, input: WebDragOptions, host: DragHost): {
    handle: {
        readonly dragging: boolean;
        readonly settling: boolean;
        readonly paused: boolean;
        readonly disposed: boolean;
        readonly position: DragPoint;
        pause(): void;
        play(): void;
        readonly animation: (PlaybackAnimation & {
            readonly ready: Promise<void>;
        }) | undefined;
        update(state: {
            disabled: boolean;
        }): void;
        cancel: () => void;
        dispose: () => void;
    };
    refresh: () => void;
    detach: () => void;
};
//# sourceMappingURL=drag.d.ts.map