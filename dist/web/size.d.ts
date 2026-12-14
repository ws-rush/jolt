import type { Animation } from '../core/playback.js';
import type { FrameScheduler } from './scheduler.js';
import type { AnimateOptions, DistributiveOmit, SpringName } from './types.js';
import type { WebBinding } from './value.js';
export type WebSizeValues = Partial<Record<'width' | 'height', number | 'auto'>>;
export type WebSizeOptions = DistributiveOmit<AnimateOptions, 'relative' | 'layer' | 'stagger' | 'repeat' | 'repeatType' | 'repeatDelay' | 'times' | 'easeTrack'>;
export interface WebSizeAnimation extends Animation {
    readonly paused: boolean;
    pause(): void;
    play(): void;
    stop(options?: {
        restore?: boolean;
    }): void;
}
export interface SizeHost {
    scheduler: FrameScheduler;
    settings(): {
        timeScale: number;
        reducedMotion: boolean;
    };
    geometry(target: HTMLElement): WebBinding;
    forget(): void;
}
export declare function validateSize(values: WebSizeValues, change: unknown, options?: WebSizeOptions | SpringName): import("../core/transition.js").ResolvedTransition;
export declare class SizeOperation implements WebSizeAnimation {
    private target;
    private values;
    private host;
    readonly finished: Promise<boolean>;
    private resolve;
    private reject;
    private dimensions;
    private ended;
    paused: boolean;
    private at;
    private held;
    private lease?;
    private complete;
    private measured;
    private transition;
    private task;
    constructor(target: HTMLElement, values: WebSizeValues, change: (() => void) | undefined, options: WebSizeOptions | SpringName | undefined, host: SizeHost, previous?: SizeOperation);
    private valid;
    private measure;
    private update;
    private write;
    private finish;
    private fail;
    private handoff;
    pause(): void;
    play(): void;
    stop(options?: {
        restore?: boolean;
    }): void;
    reduced(): void;
    detach(): void;
    then<A = boolean, B = never>(yes?: ((value: boolean) => A | PromiseLike<A>) | null, no?: ((error: unknown) => B | PromiseLike<B>) | null): Promise<A | B>;
}
//# sourceMappingURL=size.d.ts.map