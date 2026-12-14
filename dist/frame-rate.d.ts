import type { View } from '@nativescript/core';
import { type FrameRateTier } from './core/frame-rate.js';
import type { Track } from './track.js';
export type FrameRatePolicy = 'maximum' | 'motion';
export declare const frameRatePolicy: () => FrameRatePolicy;
export declare function setFrameRatePolicy(next: FrameRatePolicy): void;
/** The tier a native driver requests for one track, or undefined under the `maximum` policy. */
export declare function trackFrameRate(view: View, track: Track): FrameRateTier | undefined;
//# sourceMappingURL=frame-rate.d.ts.map