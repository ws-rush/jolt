import { GridLayout } from '@nativescript/core';
import { type ScrollHandoffSource } from '../scroll-handoff.js';
export { scrollHandoff } from '../scroll-handoff.js';
export type { ScrollHandoffAdapter, ScrollHandoffSource } from '../scroll-handoff.js';
export { gestureRelations } from '../core/gesture-relations.js';
export type { GestureRelation, GestureRelations } from '../core/gesture-relations.js';
import { type DerivedValue, type SpringValueOptions } from '../motion-value.js';
/** A GridLayout that provides native gesture dispatch and nested-scroll consumption. */
export declare class GestureSurface extends GridLayout {
    createNativeView(): Object;
}
export interface GesturePosition {
    x: number;
    y: number;
    scale: number;
    rotate: number;
}
export interface GestureEvent extends GesturePosition {
    velocityX: number;
    velocityY: number;
}
export interface GestureBounds {
    left?: number;
    right?: number;
    top?: number;
    bottom?: number;
}
export interface GesturesOptions {
    pan?: boolean | {
        axis?: 'x' | 'y' | 'both';
        threshold?: number;
        failOffset?: number;
        bounds?: GestureBounds;
    };
    pinch?: boolean | {
        min?: number;
        max?: number;
    };
    rotate?: boolean;
    initial?: Partial<GesturePosition>;
    spring?: Pick<SpringValueOptions, 'stiffness' | 'damping' | 'mass'>;
    /** Descendant Core ScrollView, or a native list/collection adapter with the same pan axis. */
    scrollView?: ScrollHandoffSource;
    /** First contact, before pan recognition; useful when a touch interrupts a spring. */
    onContactStart?: (event: GestureEvent) => void;
    /** Last contact released or cancelled, including a touch that never becomes a pan. */
    onContactEnd?: (event: GestureEvent) => void;
    onStart?: (event: GestureEvent) => void;
    /** Once per frame in which a recognized gesture changed the position. Opts into frame reads. */
    onMove?: (event: GestureEvent) => void;
    /** After a release, a cancellation or `settleTo()`, once every value is at rest. */
    onSettled?: (event: GestureEvent) => void;
    onEnd?: (event: GestureEvent) => void;
    onCancel?: (event: GestureEvent) => void;
    onTap?: (event: GestureEvent) => void;
    onDoubleTap?: (event: GestureEvent) => void;
}
export interface Gestures {
    readonly x: DerivedValue;
    readonly y: DerivedValue;
    readonly scale: DerivedValue;
    readonly rotate: DerivedValue;
    readonly position: GesturePosition;
    readonly active: boolean;
    readonly paused: boolean;
    readonly disposed: boolean;
    /** Spring toward a new position, carrying the last contact's velocity. */
    settleTo(position: Partial<GesturePosition>): void;
    jumpTo(position: Partial<GesturePosition>): void;
    updateBounds(bounds: GestureBounds): void;
    cancel(): void;
    pause(): void;
    play(): void;
    dispose(): void;
}
/** Compose native pan/pinch/rotation and exclusive single/double taps on one surface. */
export declare function gestures(surface: GestureSurface, options?: GesturesOptions): Gestures;
//# sourceMappingURL=index.d.ts.map