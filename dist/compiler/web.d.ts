import type { MotionDescription } from '../core/description.js';
import type { Preset } from '../web/types.js';
import type { Literal } from './scan.js';
/** One effect the Web core would create for an element at rest. */
export interface CapturedEffect {
    /** `transform`, `opacity` or another CSS property, camel-cased. */
    group: string;
    keyframes: {
        value: string;
        offset: number;
        easing: string;
    }[];
    delay: number;
    duration: number;
    iterations: number;
    direction: 'normal' | 'alternate';
}
export interface StaggerSpacing {
    each: number;
    from: 'first' | 'last' | 'center' | number;
}
export interface WebPlan {
    effects: CapturedEffect[];
    /** The same motion under `prefers-reduced-motion: reduce`. */
    reduced: CapturedEffect[];
    stagger?: StaggerSpacing;
    /** When one element's motion looks done, with and without reduced motion. */
    arrival?: [number, number];
}
/** The motion description the Web core plays for these `animate()` arguments. */
export declare function describeWebMotion(animation: string | Record<string, Literal>, options?: Record<string, Literal> | string, custom?: ReadonlyMap<string, Preset>): MotionDescription;
/** Effects the core creates for one element that starts this motion from rest. */
export declare function captureEffects(motion: MotionDescription, reduced?: boolean, timing?: {
    arrival: number;
}): CapturedEffect[];
export declare function planWebMotion(animation: string | Record<string, Literal>, options?: Record<string, Literal> | string, extra?: {
    presets?: ReadonlyMap<string, Preset>;
    arrival?: boolean;
}): WebPlan;
/** FNV-1a over the text, in base 36: stable names for identical motion. */
export declare function hash(text: string): string;
export interface CompiledRule {
    className: string;
    css: string;
}
/**
 * An entrance: CSS that plays the motion as soon as the element is rendered. `release`
 * names properties that hover or press feedback on the same element also animates.
 */
export declare function entranceCss(plan: WebPlan, release?: readonly string[]): CompiledRule;
export declare const defaultViewRange = "entry 0% cover 30%";
/**
 * An in-view entrance: the motion follows the element across the viewport with
 * `animation-timeline: view()`. Browsers without view timelines skip the rule.
 */
export declare function inViewCss(plan: WebPlan, range?: string, release?: readonly string[]): CompiledRule;
export interface StateMotion {
    values: Record<string, Literal>;
    transition?: Record<string, Literal> | string;
}
/** The core's effect groups that hover or press values change outside of transforms. */
export declare function stateGroups(state: StateMotion | undefined): string[];
/**
 * Hover and press feedback. The element returns to rest with the transition of the
 * state it leaves; under reduced motion, transforms change at once.
 */
export declare function interactionCss(hover?: StateMotion, press?: StateMotion): CompiledRule;
//# sourceMappingURL=web.d.ts.map