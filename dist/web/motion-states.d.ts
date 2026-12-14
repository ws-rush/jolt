import type { Animation } from '../core/playback.js';
import type { Keyframes, KeyframeProperty, Values, Transition, SpringName, DistributiveOmit } from './types.js';
import type { WebAnimation } from './public.js';
import type { WebMotionScope } from './scope.js';
type StateCurve = SpringName | DistributiveOmit<Transition, 'repeat' | 'repeatType' | 'repeatDelay'>;
export type WebStateTransition<T extends string = string> = StateCurve | (Exclude<StateCurve, string> & (string extends T ? unknown : {
    [K in T]?: StateCurve;
}));
export type WebMotionState<K extends PropertyKey = string> = Partial<Record<K, Values>>;
export type WebMotionDefinitions<T, S> = S & {
    [N in keyof S]: Record<Exclude<keyof S[N], keyof T>, never> & {
        [K in keyof S[N]]: Record<Exclude<keyof S[N][K], KeyframeProperty>, never>;
    };
};
export interface WebMotionStatesOptions<T extends string = string> {
    transition?: WebStateTransition<T>;
    scope?: WebMotionScope;
}
export interface WebMotionStates<S extends string = string, T extends string = string> {
    readonly current: S | undefined;
    readonly settled: S | undefined;
    readonly disposed: boolean;
    readonly paused: boolean;
    to(state: S, transition?: WebStateTransition<T>): Animation;
    attach(target: T, element: HTMLElement | null): void;
    ref(target: T): (element: HTMLElement | null) => void;
    pause(): void;
    play(): void;
    stop(): void;
    dispose(): void;
}
export interface StateHost {
    assert(): void;
    validateTarget(target: HTMLElement): void;
    /** Validation is performed even for absent targets; no ownership is acquired. */
    prepare(target: HTMLElement | null, frames: Keyframes, transition: StateCurve): () => WebAnimation;
    set(target: HTMLElement, frames: Values): void;
    forget(): void;
}
/** Named transitions retain only their own handles, including when refs change. */
export declare function createMotionStates<T extends Record<string, HTMLElement | null>, const S extends Record<string, WebMotionState<keyof T>>>(targets: T, definitions: WebMotionDefinitions<T, S>, options: WebMotionStatesOptions<Extract<keyof T, string>>, host: StateHost): WebMotionStates<Extract<keyof S, string>, Extract<keyof T, string>>;
export {};
//# sourceMappingURL=motion-states.d.ts.map