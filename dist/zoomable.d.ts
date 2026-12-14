import { type ZoomSnapshot } from './zoom-native.js';
import type { Target } from './types.js';
export type ZoomState = Readonly<ZoomSnapshot>;
export interface PhotoDismissal {
    readonly state: ZoomState;
    /** Release velocity in viewport-local DIPs per second. */
    readonly velocity: number;
    /** Return to the viewer. False means this intent is obsolete. */
    cancel(): boolean;
    /** Release explicitly when the image outlives its route. Unloading also disposes it. */
    complete(): boolean;
}
export interface ZoomableOptions {
    /** Direct parent of the Image. Its bounds are the clipping/pointer viewport. */
    viewport?: Target;
    /** Relative zoom range. Defaults to [1, 5]; minimum must be >= 1. */
    scale?: readonly [number, number];
    /** Double-tap zoom, clamped into the configured range. Defaults to 2.5. */
    doubleTap?: number;
    dismiss?: 'vertical' | false;
    /** These views follow dismissal natively; no JS progress callback is needed. */
    backdrop?: Target;
    chrome?: Target;
    /** One terminal intent per drag/programmatic close. App/router owns navigation. */
    onDismiss?: (dismissal: PhotoDismissal) => void;
    /** Called at rest, never on each pointer/frame update. */
    onSettled?: (state: ZoomState) => void;
    /** Setup failed after loading; resources are disposed before this callback. */
    onError?: (error: Error) => void;
}
export interface Zoomable {
    readonly ready: boolean;
    readonly error: Error | undefined;
    readonly state: ZoomState;
    /** Native adapter entry point for native navigation integrations. */
    readonly nativeController: object | undefined;
    zoomTo(scale: number, focus?: {
        x: number;
        y: number;
    }, animated?: boolean): void;
    reset(animated?: boolean): void;
    requestDismiss(): void;
    cancelDismiss(): void;
    dispose(): void;
}
/** Makes an Image interactive without per-frame JS. Owns its transforms until disposed. */
export declare function zoomable(target: Target, options?: ZoomableOptions): Zoomable;
//# sourceMappingURL=zoomable.d.ts.map