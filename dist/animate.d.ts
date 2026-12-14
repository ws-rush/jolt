import type { PlaybackAnimation } from './playback.js';
import type { PreparedPath } from './path.js';
import { View } from '@nativescript/core';
import { type Animation } from './engine.js';
import { type PresetName } from './presets.js';
import type { MotionValue, ValueAnimationOptions } from './motion-value.js';
import { type Property } from './properties.js';
import { type SpringName } from './transition.js';
import type { AnimateOptions, DecayOptions, DecayVelocity, Keyframes, KeyframeProperty, Target, Values } from './types.js';
/**
 * Animates one view, or several. Takes keyframes or the name of a preset,
 * and a transition or the name of a spring. A motion value animates to a number.
 *
 * ```ts
 * animate(card, 'fadeInUp')
 * animate(card, { scale: 1.1, rotate: [0, 90] }, 'bouncy')
 * animate(rows, 'fadeInUp', { stagger: 40 })
 * animate(progress, 1, 'snappy')
 * ```
 */
export declare function animate(value: MotionValue, to: number | readonly (number | null)[], transition?: ValueAnimationOptions | SpringName): PlaybackAnimation;
export declare function animate(target: Target | readonly Target[], animation: Keyframes | PresetName, options?: AnimateOptions | SpringName): PlaybackAnimation;
/** Validate and snapshot a complete animation before changing any view ownership. */
export declare function prepareAnimation(target: Target | readonly Target[], animation: Keyframes | PresetName, options?: AnimateOptions | SpringName): () => PlaybackAnimation;
/** Starts at the current translation and slows down from a velocity in DIPs per second. */
export declare function decay(target: Target | readonly Target[], velocity: DecayVelocity, options?: DecayOptions): PlaybackAnimation;
/**
 * Stops all or selected properties at their current values. `scale` stops both axes.
 * A motion value stops where it is, and so do the views bound to it.
 */
export declare function stop(value: MotionValue, options?: {
    layer?: string;
}): void;
export declare function stop(target: Target | readonly Target[], properties?: readonly KeyframeProperty[], options?: {
    layer?: string;
}): void;
/**
 * Applies values at once, stopping whatever animates those properties.
 * `scale` sets both axes. A view that isn't loaded yet gets them right away.
 *
 * ```ts
 * set(logo, { opacity: 1, scale: 1, y: 0 })
 * ```
 */
export declare function set(value: MotionValue, to: number): void;
export declare function set(target: Target | readonly Target[], values: Values): void;
/** Plays several animations as one: finished once they all are, and stopped together. */
export declare function group(animations: readonly Animation[]): Animation;
export declare function toView(target: Target): View;
export declare function toViews(target: Target | readonly Target[]): View[];
/** Each property the animation touches, with the value it starts from when it sets one. */
export declare function startingValues(animation: Keyframes | PresetName, options?: AnimateOptions | SpringName): Map<Property, number | null>;
/** Each property the animation touches, with the value it leaves behind when that is known up front. */
export declare function endingValues(animation: Keyframes | PresetName, options?: AnimateOptions | SpringName): Map<Property, number | null>;
export declare function expandKeyframes(keyframes: Keyframes, path?: PreparedPath): [Property, (number | null)[]][];
//# sourceMappingURL=animate.d.ts.map