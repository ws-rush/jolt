import { type View } from '@nativescript/core';
import { type Driver } from './driver/index.js';
import type { Track } from './track.js';
import { resolveHaptic, type HapticStyle, type HapticOptions } from './core/haptic.js';
export { resolveHaptic };
export type { HapticStyle, HapticOptions, Haptic } from './core/haptic.js';
export interface HapticRequestOptions {
    /** Requests through this view's window. Defaults to the foreground window. */
    view?: View;
}
export interface HapticResult {
    readonly backend: 'impact' | 'feedback' | 'none';
    /** Requested means the platform took the request, never proof of tactile output. */
    readonly status: 'requested' | 'unavailable' | 'blocked' | 'disabled';
}
export declare function hapticBackend(): HapticResult['backend'];
/**
 * One impact on request, under the conditions of the `haptic` transition option.
 *
 * ```ts
 * const { status } = haptic('light', { view: toggle })
 * ```
 */
export declare function haptic(style: HapticStyle, options?: HapticRequestOptions): HapticResult;
/** Discrete feedback only: animation playback remains entirely native. */
export declare function playHaptics(view: View, tracks: readonly Track[], options: HapticOptions | undefined, driver: Driver, startedAt: number, elapsedTime?: () => number): {
    cancel: () => void;
    pause(): void;
    play(): void;
    seek(): void;
    finish(): void;
} | undefined;
//# sourceMappingURL=haptics.d.ts.map