import { type Animation } from './engine.js';
import type { MotionValue, ValueAnimationOptions } from './motion-value.js';
import type { PresetName } from './presets.js';
import type { SpringName } from './transition.js';
import type { AnimateOptions, Keyframes, Target } from './types.js';
/** Absolute milliseconds, a signed offset from the previous arrival, or its start. */
export type SequencePosition = number | '<' | `${'+' | '-'}${number}`;
export type SequenceOptions = AnimateOptions & {
    at?: SequencePosition;
};
export type Step = readonly [
    target: Target | readonly Target[],
    animation: Keyframes | PresetName,
    options?: SequenceOptions | SpringName
] | (() => Animation);
/** A participant that can genuinely freeze and continue, rather than restart. */
export interface PlayableAnimation extends Animation {
    pause(): void;
    play(): void;
    readonly paused: boolean;
    readonly duration?: number;
}
export type TimelineStep = Exclude<Step, () => Animation> | readonly [
    MotionValue,
    number | readonly (number | null)[],
    ((ValueAnimationOptions & {
        at?: SequencePosition;
    }) | SpringName)?
] | {
    readonly at?: SequencePosition;
    readonly run: () => PlayableAnimation;
} | (() => PlayableAnimation);
export interface TimelineAnimation extends PlayableAnimation {
    /** Unknown until every step has activated and every participant reports a duration. */
    readonly duration: number | undefined;
}
/** Overlapping steps with a shared pause/resume control, including pending launches. */
export declare function timeline(steps: readonly TimelineStep[]): TimelineAnimation;
/**
 * By default a step starts once the previous one looks done. `at` can overlap
 * that arrival, share the previous start, or select an absolute timeline time.
 * Views in later steps take their first absolute keyframe right away, so a title
 * that fades in third doesn't show up before its turn. Relative and null keyframes
 * read the current value when their step starts.
 *
 * ```ts
 * await sequence([
 *   [logo, 'popIn'],
 *   [title, 'fadeInUp', { at: '-150' }],
 *   [buttons, 'fadeInUp', { stagger: 50, at: '<' }],
 * ])
 * ```
 */
export declare function sequence(steps: readonly Step[]): Animation;
//# sourceMappingURL=sequence.d.ts.map