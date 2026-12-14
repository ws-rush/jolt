import type { GestureEndpoint, GestureRecognizerKind } from './core/gesture-relations.js';
import { type Image, type View } from '@nativescript/core';
export interface ZoomSnapshot {
    x: number;
    y: number;
    scale: number;
    progress: number;
    pending: boolean;
}
export interface ZoomDriver {
    endpoint?(kind?: GestureRecognizerKind): GestureEndpoint;
    readonly native: object;
    readonly state: ZoomSnapshot;
    zoom(scale: number, x: number, y: number, animated: boolean): void;
    reset(animated: boolean): void;
    requestDismiss(): void;
    setReduced(value: boolean): void;
    setActive(value: boolean): void;
    layout(): void;
    stop(): void;
}
export interface ZoomSettings {
    minimum: number;
    maximum: number;
    doubleTap: number;
    dismiss: boolean;
    reduced: boolean;
    backdrop?: View;
    chrome?: View;
}
export declare function createZoomDriver(image: Image, viewport: View, options: ZoomSettings, dismiss: (x: number, y: number, scale: number, velocity: number, progress: number) => void, settled: (x: number, y: number, scale: number) => void): ZoomDriver;
//# sourceMappingURL=zoom-native.d.ts.map