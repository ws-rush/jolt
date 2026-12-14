import type { View } from '@nativescript/core';
import type { Track } from '../track.js';
/** Preferred Hz for the native keyframe playback: 0 asks for the screen's maximum. */
export declare function trackHertz(view: View, track: Track): number;
/**
 * iOS 15+. The app must opt in through CADisableMinimumFrameDurationOnPhone.
 * The maximum keeps 80 Hz as its floor; a lower tier prefers its rate and lets the
 * system go down to half of it.
 */
export declare function applyFrameRate(animation: CAAnimation, view: View, track: Track): void;
//# sourceMappingURL=ios-frame-rate.d.ts.map