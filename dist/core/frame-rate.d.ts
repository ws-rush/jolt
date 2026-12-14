import type { Property } from './properties.js';
/**
 * How often a motion needs a new frame. `maximum` is the screen's top rate, `standard`
 * 60 Hz and `low` 30 Hz.
 */
export type FrameRateTier = 'maximum' | 'standard' | 'low';
export interface FrameRateSize {
    width: number;
    height: number;
}
/**
 * Peak on-screen speeds, in DIPs per second, that each tier still draws in steps of at
 * most `step` DIPs. Faster motion moves up a tier.
 */
export declare const frameRateSpeeds: {
    readonly low: {
        readonly hertz: 30;
        readonly step: 1;
    };
    readonly standard: {
        readonly hertz: 60;
        readonly step: 4;
    };
};
/** Changes without movement (opacity, colors): fraction of the full range per second. */
export declare const frameRateChanges: {
    readonly low: 1;
};
/**
 * The lowest tier that still draws this motion without visible steps. Movement uses the
 * fastest on-screen speed between samples; a scale or rotation needs the view size, and
 * without it the motion keeps the maximum. Opacity and colors never need more than
 * `standard`.
 */
export declare function frameRateTier(track: {
    readonly property: Property;
    readonly duration: number;
    readonly times: readonly number[];
    readonly values: readonly number[];
}, size?: FrameRateSize): FrameRateTier;
/** Preferred frames per second for a tier on a screen that tops out at `maximum`. */
export declare function frameRateHertz(tier: FrameRateTier, maximum: number): number;
//# sourceMappingURL=frame-rate.d.ts.map