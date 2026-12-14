import type { View } from '@nativescript/core';
import type { Track } from '../track.js';
import type { Driver } from './index.js';
/**
 * Android 15+: a view asks for the highest tier among its playing tracks, and gets its
 * own request back when the last one ends. Returns the release, or undefined when the
 * policy or the platform leaves the frame rate alone.
 */
export declare function requestFrameRate(view: View, track: Track): (() => void) | undefined;
/** Wraps `play` so each animation holds its frame-rate request until it ends or stops. */
export declare function withFrameRates(driver: Driver): Driver;
//# sourceMappingURL=android-frame-rate.d.ts.map