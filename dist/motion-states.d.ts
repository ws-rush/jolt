import { type ColorValue } from './color.js';
import type { Animation } from './engine.js';
import type { KeyframeProperty, Target } from './types.js';
import type { MotionScope } from './motion-scope.js';
/** Absolute endpoints only; keyframe arrays, paths and relative offsets are not states. */
export type MotionValues = {
    [K in KeyframeProperty]?: K extends 'color' | 'backgroundColor' | 'borderColor' ? ColorValue : number;
};
export type MotionState<K extends PropertyKey = string> = Partial<Record<K, MotionValues>>;
/** Preserve inference while rejecting unknown target/property keys. */
export type MotionDefinitions<T, S> = S & {
    [N in keyof S]: Record<Exclude<keyof S[N], keyof T>, never> & {
        [K in keyof S[N]]: Record<Exclude<keyof S[N][K], KeyframeProperty>, never>;
    };
};
import { type StateTransition } from './core/state-transition.js';
export type { StateTransition } from './core/state-transition.js';
export interface MotionStatesOptions<T extends string = string> {
    transition?: StateTransition<T>;
    scope?: MotionScope;
}
export interface MotionStates<S extends string = string, T extends string = string> {
    /** Latest requested state, not a claim that playback has finished. */
    readonly current: S | undefined;
    readonly settled: S | undefined;
    readonly disposed: boolean;
    readonly paused: boolean;
    to(state: S, transition?: StateTransition<T>): Animation;
    /**
     * Point a target at a new view, or at none with `null`. The new view takes the current
     * state at once, or joins the transition in progress from where it is.
     */
    attach(target: T, view: Target | null): void;
    /** A stable callback for a template ref: attaches the element and detaches it on unmount. */
    ref(target: T): (view: Target | null) => void;
    pause(): void;
    play(): void;
    stop(): void;
    dispose(): void;
}
/** Coordinated named targets. Omitted properties freeze when leaving their previous state. */
export declare function motionStates<T extends Record<string, Target | null>, const S extends Record<string, MotionState<keyof T>>>(targets: T, definitions: MotionDefinitions<T, S>, options?: MotionStatesOptions<Extract<keyof T, string>>): MotionStates<Extract<keyof S, string>, Extract<keyof T, string>>;
//# sourceMappingURL=motion-states.d.ts.map