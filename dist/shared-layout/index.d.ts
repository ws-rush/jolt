import type { Spring, Tween, SpringName } from '../transition.js';
import type { Target } from '../types.js';
export type SharedLayoutTransition = Omit<Spring, 'repeat' | 'repeatType' | 'repeatDelay'> | Omit<Tween, 'repeat' | 'repeatType' | 'repeatDelay'> | SpringName;
export interface SharedLayoutOptions {
    transition?: SharedLayoutTransition;
    /** Bound the wait for Vue/native layout, in milliseconds. Default: 500. */
    layoutTimeout?: number;
    /** Total pixel budget, including temporary reversal captures. Default: 8 million (32 MB RGBA). */
    maxSnapshotPixels?: number;
}
export interface SharedLayoutAttachment {
    /** Images scale uniformly to fill the moving clip. Container content crossfades at its original size. */
    content?: 'image' | 'container';
    /** Uniform clipping radius in DIPs; defaults to the view's numeric borderRadius. */
    radius?: number;
}
export interface SharedLayoutResult {
    status: 'completed' | 'cancelled' | 'unavailable';
    reason?: 'interrupted' | 'cancelled' | 'unloaded' | 'suspended' | 'reduced-motion' | 'missing-source' | 'missing-target' | 'unsupported-target' | 'layout-timeout' | 'geometry-changed';
}
export interface SharedLayoutAnimation {
    readonly finished: Promise<SharedLayoutResult>;
    cancel(): void;
    stop(): void;
}
export interface SharedLayout {
    /** Register one identity. Replacing it is allowed inside transition(); stale disposers cannot detach its replacement. */
    attach(view: Target, key: string, options?: SharedLayoutAttachment): () => void;
    /** Captures before the synchronous mutation, then resolves identities after the next native layout. */
    transition(change: () => void, transition?: SharedLayoutTransition): SharedLayoutAnimation;
    readonly active: boolean;
    readonly paused: boolean;
    cancel(): void;
    pause(): void;
    play(): void;
    dispose(): void;
}
/** Optional same-page shared identities; all moving snapshots are evaluated by the native runtime. */
export declare function sharedLayout(container: Target, options?: SharedLayoutOptions): SharedLayout;
//# sourceMappingURL=index.d.ts.map