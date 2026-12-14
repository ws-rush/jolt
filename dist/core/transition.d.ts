import { type Easing, type EasingFunction } from './easing.js';
import type { Property } from './properties.js';
import { type SpringPhysics } from './spring.js';
import type { DragCurve } from './drag-physics.js';
export interface Timing {
    /** Milliseconds to wait before starting. The first keyframe is applied right away. */
    delay?: number;
    /** How many more times to play it. `Infinity` keeps going until stopped. */
    repeat?: number;
    /** `reverse` plays every other repeat backwards. */
    repeatType?: 'loop' | 'reverse';
    /**
     * Milliseconds to hold the end value before each repeat. The first play doesn't wait.
     * `[min, max]` draws a new pause for each repeat.
     */
    repeatDelay?: number | RepeatDelayRange;
}
export type RepeatDelayRange = readonly [min: number, max: number];
export interface Tween extends Timing {
    type?: 'tween';
    /** Milliseconds. */
    duration?: number;
    /** One easing, or one per segment between keyframes. */
    ease?: Easing | readonly Easing[];
    /** Where each keyframe sits, from 0 to 1. Evenly spaced by default. */
    times?: readonly number[];
    /**
     * Run one `ease` over the whole track instead of each segment, with straight lines
     * between keyframes, like React Native's `interpolate`.
     */
    easeTrack?: boolean;
}
export interface Spring extends Timing {
    type?: 'spring';
    stiffness?: number;
    damping?: number;
    mass?: number;
    /** From -1 to 1. 0 settles without overshooting, higher values bounce more. */
    bounce?: number;
    /** How long the spring feels, in milliseconds. Goes with `bounce`, ignored with `stiffness`, `damping` or `mass`. */
    duration?: number;
    /** Units per second. Defaults to the velocity of the animation it interrupts. */
    velocity?: number;
}
export interface Gravity extends Timing {
    type: 'gravity';
    /** Positive acceleration toward the final value, in units per second squared. Default 1800. */
    acceleration?: number;
    /** Fraction of impact speed retained by each bounce, from 0 (no bounce) to less than 1. Default 0.55. */
    restitution?: number;
    /** Signed units per second. Defaults to the velocity of the animation it interrupts. */
    velocity?: number;
    /** Duration is determined by the physical parameters. */
    duration?: never;
}
export type Transition = Tween | Spring | Gravity;
export type SpringName = 'smooth' | 'snappy' | 'bouncy';
export declare const springs: Record<SpringName, Spring>;
export interface OrigamiSpring {
    /** React Native's default is 7. */
    friction?: number;
    /** React Native's default is 40. */
    tension?: number;
}
/**
 * The spring React Native's `Animated.spring` plays for `friction` and `tension`,
 * converted with the same Origami formulas.
 *
 * ```ts
 * animate(card, { x: 100 }, origamiSpring({ friction: 7, tension: 40 }))
 * ```
 */
export declare function origamiSpring({ friction, tension, }?: OrigamiSpring): Spring;
export type Curve = DragCurve | {
    type: 'gravity';
    acceleration: number;
    restitution: number;
    velocity: number | undefined;
} | {
    type: 'tween';
    duration: number;
    ease: readonly EasingFunction[];
    times: readonly number[] | undefined;
    /** One easing over the whole track; `ease` is then linear per segment. */
    track?: EasingFunction;
} | {
    type: 'spring';
    physics: SpringPhysics;
    velocity: number | undefined;
} | {
    type: 'decay';
    friction: number;
    velocity: number;
    snap: readonly number[] | undefined;
};
export interface ResolvedTransition {
    curve: Curve;
    delay: number;
    repeat: number;
    reverse: boolean;
    repeatDelay?: number | RepeatDelayRange;
    /** Draws the pauses of a `repeatDelay` range; tracks of one animation share it. */
    seed?: number;
}
export declare const DEFAULT_DURATION = 300;
export declare function hasCurve(transition: Transition): boolean;
export declare function timingOf(transition: Transition): Timing;
/**
 * Timing merges key by key. Over a tween, a curve that stays a tween merges key by key too;
 * otherwise the curve is taken whole from whichever side has one.
 */
export declare function mergeTransitions(base: Transition, override: Transition): Transition;
/** Drops inherited `times` and per-segment easings that don't fit this property's keyframes. */
export declare function fitTransition(transition: Transition, keyframes: number): Transition;
export declare function resolveTransition(transition: Transition, property: Property, keyframes: number): ResolvedTransition;
//# sourceMappingURL=transition.d.ts.map