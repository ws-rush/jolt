import type { SpringParams } from '../core/spring.js';
import type { WebReadableValue } from './value.js';
import { type InteractionHost, type WebInteraction, type Uses } from './interaction.js';
import { type WebGestureScrollOptions } from './gesture-scroll.js';
export interface WebGesturePosition {
    x: number;
    y: number;
    scale: number;
    rotate: number;
}
export interface WebGestureBounds {
    left?: number;
    right?: number;
    top?: number;
    bottom?: number;
}
export interface WebGestureEvent extends WebGesturePosition {
    velocityX: number;
    velocityY: number;
    /** Focal point in viewport CSS pixels. */
    clientX: number;
    clientY: number;
    contacts: number;
}
export interface WebGesturesOptions {
    pan?: boolean | {
        axis?: 'x' | 'y' | 'both';
        threshold?: number;
        failOffset?: number;
        bounds?: WebGestureBounds | ((position: WebGesturePosition) => WebGestureBounds);
    };
    pinch?: boolean | {
        min?: number;
        max?: number;
    };
    rotate?: boolean;
    initial?: Partial<WebGesturePosition>;
    spring?: SpringParams;
    scroll?: WebGestureScrollOptions;
    onContactStart?: (event: WebGestureEvent) => void;
    onContactEnd?: (event: WebGestureEvent) => void;
    onStart?: (event: WebGestureEvent) => void;
    onMove?: (event: WebGestureEvent) => void;
    onSettled?: (event: WebGestureEvent) => void;
    onEnd?: (event: WebGestureEvent) => void;
    onCancel?: (event: WebGestureEvent) => void;
    onTap?: (event: WebGestureEvent) => void;
    onDoubleTap?: (event: WebGestureEvent) => void;
}
export interface WebGestures extends WebInteraction {
    readonly x: WebReadableValue;
    readonly y: WebReadableValue;
    readonly scale: WebReadableValue;
    readonly rotate: WebReadableValue;
    readonly position: WebGesturePosition;
    readonly active: boolean;
    readonly contacts: number;
    settleTo(position: Partial<WebGesturePosition>): void;
    jumpTo(position: Partial<WebGesturePosition>): void;
    updateBounds(bounds: WebGestureBounds): void;
}
/** A photo at minimum zoom can fail its pan while retaining pinch recognition. */
export declare function setGesturePanPolicy(controller: WebGestures, accepts: () => boolean): void;
export declare function createGestures(target: HTMLElement, options: WebGesturesOptions, host: InteractionHost & Uses<'motionValue'>): WebGestures;
//# sourceMappingURL=gestures.d.ts.map