import { type Frame } from '@nativescript/core';
import { type SharedReturnTarget } from './return-target.js';
export { resolveListTarget } from './return-target.js';
export type { SharedReturnSignal } from './return-signal.js';
export type { SharedReturnContext, SharedReturnTarget } from './return-target.js';
import type { SharedLayoutOptions, SharedLayoutTransition } from '../shared-layout/index.js';
export type SharedNavigationStatus = 'completed' | 'cancelled' | 'unavailable' | 'failed';
export interface SharedNavigationResult {
    status: SharedNavigationStatus;
    reason?: string;
    /** The Frame committed a different page. Cancelling motion never rolls a route back. */
    navigated: boolean;
    error?: unknown;
}
export interface SharedNavigationOptions extends SharedLayoutOptions {
    /** Bound route guards/page creation. Default 3000 ms; maximum 10000 ms. */
    navigationTimeout?: number;
}
export interface SharedNavigationRequest {
    /** Capture a dragged static image with its current viewport clipping. */
    allowClippedSource?: boolean;
    /** Current window-space translation velocity, in DIPs per second. Spring flights only. */
    velocity?: Readonly<{
        x: number;
        y: number;
    }>;
    /** Resolve the current return view after the destination page has been mounted. */
    returnTarget?: SharedReturnTarget;
    /** Retain the visible source page while the return target is realized (within the pixel budget). */
    holdSource?: boolean;
    /** Called after native capture, before route mutation; useful for releasing a held viewer pose. */
    onCaptured?: () => void;
    /** Optional lower per-flight budget when another native presentation retains pixels. */
    maxSnapshotPixels?: number;
    /** Match exactly one sharedTransitionTag on each page in this Frame. */
    tag: string;
    /** Called once, after capture. Pass these options to Frame.navigate/router.push/back. */
    navigate(options: Readonly<{
        animated: false;
    }>): unknown;
    transition?: SharedLayoutTransition;
}
export interface SharedNavigationAnimation {
    finished: Promise<SharedNavigationResult>;
    /** Ends only the visual overlay. The route belongs to the Frame/router. */
    cancel(): void;
}
export interface SharedNavigation {
    readonly state: 'idle' | 'preparing' | 'running' | 'disposed';
    /** Single flight: a concurrent request returns unavailable/busy without invoking its route. */
    navigate(request: SharedNavigationRequest): SharedNavigationAnimation;
    dispose(): void;
}
export { sharedNavigationEntry } from './entry.js';
export type { SharedNavigationEntry, SharedNavigationEntryOptions, SharedNavigationEntryEvent, SharedNavigationRouteOptions, } from './entry.js';
/** Programmatic, same-Frame navigation. Core owns routes; Jolt owns a bounded native overlay. */
export declare function sharedNavigation(frame: Frame, options?: SharedNavigationOptions): SharedNavigation;
//# sourceMappingURL=index.d.ts.map