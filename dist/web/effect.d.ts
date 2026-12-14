import type { CompilationSettings } from '../core/track.js';
import type { WebAnimation } from './public.js';
import type { InteractionHost, WebInteraction } from './interaction.js';
export interface EffectHost extends Pick<InteractionHost, 'scheduler' | 'after' | 'reduced' | 'onReduced' | 'register' | 'error'> {
    identity: object;
    document: Document;
    settings(): CompilationSettings;
    maxKeyframes: number;
    remember(animation: WebAnimation): void;
    value(source: object, color: boolean): import('./value.js').NumericValue;
    visibility(callback: () => void): () => void;
}
export type EffectTransition = import('./types.js').Transition | import('./types.js').SpringName;
export type Realm = Window & typeof globalThis;
export declare function effectTarget(target: HTMLElement, host: Pick<EffectHost, 'document'>): Realm;
export declare function effectOptions(value: object, allowed: readonly string[]): void;
export declare function finiteOption(value: number, name: string, min?: number, inclusive?: boolean): number;
/** Restore only styles still owned by the effect; external writes always survive. */
export declare class EffectStyles {
    readonly target: HTMLElement;
    private held;
    constructor(target: HTMLElement);
    set(name: string, value: string): void;
    owns(): boolean;
    restore(): void;
}
/** One rendering owner per kind, including across otherwise independent runtimes. */
export declare function effectOwnership(target: HTMLElement, kind: string, host: Pick<EffectHost, 'identity'>, dispose: () => void): () => void;
export interface EffectFrames {
    target: Element;
    frames: Keyframe[];
}
/** WAAPI plays finite visual layers. A painter opts into the existing context clock. */
export declare class EffectAnimation implements WebAnimation, WebInteraction {
    readonly host: EffectHost;
    readonly duration: number;
    private readonly render;
    private readonly settle;
    private readonly terminalTime;
    readonly ready: Promise<void>;
    readonly finished: Promise<boolean>;
    private resolve;
    private clock;
    private effects;
    private ended;
    private held;
    private completed;
    private notify;
    private unlisten;
    private cancelTimer?;
    private task;
    constructor(host: EffectHost, duration: number, frames: readonly EffectFrames[], render: ((elapsed: number) => void) | undefined, settle: (completed: boolean, elapsed: number) => void, terminalTime?: number);
    get paused(): boolean;
    get disposed(): boolean;
    time(): number;
    get progress(): number;
    set progress(value: number);
    pause(): void;
    play(): void;
    private paint;
    private sync;
    finish(completed: boolean): void;
    stop(): void;
    cancel(): void;
    dispose(): void;
    then<TResult1 = boolean, TResult2 = never>(fulfilled?: ((value: boolean) => TResult1 | PromiseLike<TResult1>) | null, rejected?: ((reason: unknown) => TResult2 | PromiseLike<TResult2>) | null): PromiseLike<TResult1 | TResult2>;
}
/** Overlay children never participate in layout, hit testing, or the accessibility tree. */
export declare function decorativeLayer(target: HTMLElement, name: string): HTMLSpanElement;
export declare function positioned(target: HTMLElement): () => void;
//# sourceMappingURL=effect.d.ts.map