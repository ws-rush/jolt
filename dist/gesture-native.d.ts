import { type View } from '@nativescript/core';
import { type DerivedValue } from './motion-value.js';
import type { GestureEndpoint, GestureRecognizerKind } from './core/gesture-relations.js';
export interface GestureSettings {
    axis: number;
    threshold: number;
    failOffset: number;
    pinch: boolean;
    rotate: boolean;
    tap: boolean;
    doubleTap: boolean;
    contactEvents: boolean;
    minX: number;
    maxX: number;
    minY: number;
    maxY: number;
    minScale: number;
    maxScale: number;
}
export interface GestureDriver {
    endpoint?(kind?: GestureRecognizerKind): GestureEndpoint;
    readonly active: boolean;
    cancel(): void;
    enabled(value: boolean): void;
    settle(values: readonly number[], animated: boolean): void;
    bounds(settings: GestureSettings): void;
    dispose(): void;
}
export declare function createGestureDriver(surface: View, scroll: View | undefined, values: readonly DerivedValue[], options: GestureSettings, callback: (state: number, vx: number, vy: number) => void): GestureDriver;
//# sourceMappingURL=gesture-native.d.ts.map