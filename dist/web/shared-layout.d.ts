import type { WebAnimation } from './public.js';
import type { AnimateOptions, SpringName } from './types.js';
import type { FrameScheduler } from './scheduler.js';
export interface WebSharedLayoutOptions {
    transition?: AnimateOptions | SpringName;
    layoutTimeout?: number;
    /** Total copied elements across all current identities/crossfades. Default 512. */
    maxElements?: number;
}
export interface WebSharedLayoutResult {
    status: 'completed' | 'cancelled' | 'unavailable';
    reason?: 'interrupted' | 'cancelled' | 'unloaded' | 'suspended' | 'reduced-motion' | 'missing-source' | 'missing-target' | 'unsupported-target' | 'layout-timeout' | 'geometry-changed';
}
export interface WebSharedLayoutAnimation {
    readonly finished: Promise<WebSharedLayoutResult>;
    cancel(): void;
    stop(): void;
}
export interface WebSharedLayout {
    attach(target: HTMLElement, key: string): () => void;
    transition(change: () => void, transition?: AnimateOptions | SpringName): WebSharedLayoutAnimation;
    readonly active: boolean;
    readonly paused: boolean;
    readonly suspended: boolean;
    readonly disposed: boolean;
    cancel(): void;
    pause(): void;
    play(): void;
    suspend(): void;
    resume(): void;
    dispose(): void;
}
interface SharedHost {
    scheduler: FrameScheduler;
    reduced(): boolean;
    preference(listener: () => void): () => void;
    animate(target: HTMLElement, frames: import('./types.js').Keyframes, options?: AnimateOptions | SpringName): WebAnimation;
    hide(target: HTMLElement): void;
    reveal(target: HTMLElement): void;
    release(target: HTMLElement): void;
    forget(): void;
}
/** Static DOM presentation copies; no rasterization, script, interactive clone or navigation. */
export declare function createSharedLayout(container: HTMLElement, options: WebSharedLayoutOptions, host: SharedHost): WebSharedLayout;
export {};
//# sourceMappingURL=shared-layout.d.ts.map