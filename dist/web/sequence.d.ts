import { type WebMotion } from './context.js';
import { type SequencePosition, type PlayableAnimation, type TimelineAnimation } from '../core/sequence.js';
import type { Animation } from '../core/playback.js';
import type { AnimateOptions, Keyframes, SpringName } from './types.js';
import type { WebMotionValue } from './value.js';
import type { WebValueAnimationOptions } from './value-playback.js';
export type { SequencePosition, PlayableAnimation, TimelineAnimation };
export type WebSequenceOptions = AnimateOptions & {
    at?: SequencePosition;
};
export type WebStep = readonly [
    HTMLElement | readonly HTMLElement[],
    Keyframes | string,
    (WebSequenceOptions | SpringName)?
] | (() => Animation);
export type WebTimelineStep = Exclude<WebStep, () => Animation> | readonly [
    WebMotionValue,
    number | readonly (number | null)[],
    ((WebValueAnimationOptions & {
        at?: SequencePosition;
    }) | SpringName)?
] | (() => PlayableAnimation) | {
    readonly at?: SequencePosition;
    readonly run: () => PlayableAnimation;
};
/**
 * Play steps one after another, or at the positions they name. Runs on the core
 * until a feature attaches the full engine; a scope adopts the sequence.
 */
export declare function sequence(motion: WebMotion, steps: readonly WebStep[]): Animation;
//# sourceMappingURL=sequence.d.ts.map