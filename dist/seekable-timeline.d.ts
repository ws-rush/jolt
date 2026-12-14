import { type MotionValue } from './motion-value.js';
import { type NumericProperty } from './core/properties.js';
import type { PlaybackAnimation } from './playback.js';
import { type Transition, type SpringName } from './transition.js';
import type { Target } from './types.js';
interface Timing {
    /** Absolute milliseconds within the containing scene. Defaults to zero. */
    at?: number;
    transition?: Transition | SpringName;
    layer?: string;
}
export type SeekableStep = (Timing & {
    target: Target;
    /** Explicit endpoints; use keyframes for several movements of the same channel. */
    keyframes: Partial<Record<NumericProperty | 'scale', readonly number[]>>;
}) | (Timing & {
    value: MotionValue;
    keyframes: readonly number[];
}) | {
    at?: number;
    steps: readonly SeekableStep[];
};
/**
 * A finite, precompiled scene. All participants share one control; no child
 * handles or callback effects are accepted. Loaded views and explicit numeric
 * keyframes keep validation and timing independent of future application code.
 */
export declare function seekableTimeline(steps: readonly SeekableStep[], options?: {
    paused?: boolean;
}): PlaybackAnimation;
export {};
//# sourceMappingURL=seekable-timeline.d.ts.map