import { type Animation } from './engine.js';
import { type MotionValue } from './motion-value.js';
import type { PlaybackAnimation } from './playback.js';
import type { Target } from './types.js';
export interface DragPoint {
    readonly x: number;
    readonly y: number;
}
export interface DragEvent extends DragPoint {
    /** DIPs per second, in the same coordinates as the translation. */
    readonly velocityX: number;
    readonly velocityY: number;
}
export interface DragRelease<A extends Animation = PlaybackAnimation> extends DragEvent {
    readonly target: DragPoint;
    /** False on interruption/cancellation. Check before applying completion effects. */
    readonly animation: A;
}
export interface DragOptions {
    /** Defaults to both. One finger only. */
    axis?: 'x' | 'y' | 'both';
    /** Absolute translateX/translateY limits in DIPs; omitted edges are unbounded. */
    bounds?: {
        left?: number;
        right?: number;
        top?: number;
        bottom?: number;
    };
    /** Closest stop to the projected landing. Arrays apply to every enabled axis. */
    snap?: readonly number[] | {
        x?: readonly number[];
        y?: readonly number[];
    };
    /** Resist beyond bounds and spring back. Defaults to false (hard limits). */
    rubberband?: boolean;
    /** Decay retention per millisecond. Defaults to 0.998. */
    friction?: number;
    /** A descendant view that alone receives the pan; the dragged view still moves. */
    handle?: Target;
    /**
     * Shows the view where the platform predicts the finger is heading, ahead of the last
     * real touch. Events, release velocity and snapping keep using real touches.
     * Defaults to false. Android needs androidx.input:input-motionprediction.
     */
    predict?: boolean;
    onStart?: (event: DragEvent) => void;
    onMove?: (event: DragEvent) => void;
    onRelease?: (event: DragRelease) => void;
    onCancel?: (event: DragEvent) => void;
    onSettle?: (position: DragPoint) => void;
}
/** Drags a motion value instead of the view. Bounds and snap points are in the value's units. */
export interface DragValueOptions extends Omit<DragOptions, 'axis' | 'snap' | 'onRelease'> {
    /** Takes the position on every move and plays the release; bind views to it to follow. */
    value: MotionValue;
    axis: 'x' | 'y';
    snap?: readonly number[];
    onRelease?: (event: DragRelease<Animation>) => void;
}
export interface Drag {
    readonly dragging: boolean;
    readonly settling: boolean;
    readonly paused: boolean;
    readonly disposed: boolean;
    /** Current presentation, including a native release animation in flight. */
    readonly position: DragPoint;
    /** Cancel contact/release at its visible position, keeping the subscription. */
    cancel(): void;
    /** Cancel and detach input. play() accepts new gestures; cancelled work stays cancelled. */
    pause(): void;
    play(): void;
    dispose(): void;
}
/**
 * Main-thread pan updates; release physics play through Jolt's native animation drivers.
 * With `value`, the gesture drives a motion value and the views bound to it.
 */
export declare function drag(target: Target, options: DragValueOptions): Drag;
export declare function drag(target: Target, options?: DragOptions): Drag;
export interface AnchoredDrag extends Drag {
    /** Offset an active contact's translation in DIPs without moving it under the finger. */
    shift(x: number, y: number): void;
}
/** Internal adapter hook: inspect the final input before native release motion changes model values. */
export declare function dragBeforeRelease(target: Target, options: DragOptions, beforeRelease: () => void): AnchoredDrag;
//# sourceMappingURL=drag.d.ts.map