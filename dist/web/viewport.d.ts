import { type StaggerInput } from '../core/stagger.js';
import type { WebAnimation } from './public.js';
import type { AnimateOptions, Keyframes, SpringName } from './types.js';
export interface WebViewportOptions {
    keyframes?: Keyframes | string;
    transition?: AnimateOptions | SpringName;
    root?: HTMLElement | null;
    rootMargin?: string;
    threshold?: number;
    once?: boolean;
    disabled?: boolean;
}
export interface WebViewportEntrance {
    readonly disposed: boolean;
    readonly suspended: boolean;
    readonly pending: number;
    readonly completed: number;
    update(state: {
        disabled: boolean;
    }): void;
    refresh(): void;
    suspend(): void;
    resume(): void;
    dispose(): void;
}
export interface ViewportHost {
    document: Document;
    alive(): boolean;
    reduced(): boolean;
    preference(listener: () => void): () => void;
    /** Spacing for the targets that enter in one observer pass. */
    stagger?: StaggerInput;
    play(index: number, delay: number): WebAnimation;
    forget(): void;
}
export declare function createViewportEntrance(targets: readonly HTMLElement[], options: WebViewportOptions, host: ViewportHost, identities?: readonly unknown[]): WebViewportEntrance & {
    reconcile(targets: readonly HTMLElement[], identities: readonly unknown[]): void;
};
//# sourceMappingURL=viewport.d.ts.map