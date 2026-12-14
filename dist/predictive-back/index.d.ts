import { type View } from '@nativescript/core';
import { springs, type Spring } from '../transition.js';
export type PredictiveBackValues = Partial<Record<'x' | 'y' | 'scale' | 'scaleX' | 'scaleY' | 'opacity' | 'rotate', readonly [number, number]>>;
export type PredictiveBackState = 'idle' | 'tracking' | 'cancelling' | 'finishing' | 'committing' | 'disposed';
export interface PredictiveBackEvent {
    state: PredictiveBackState;
    edge?: 'left' | 'right';
    /** Release sample only; updates during the gesture stay native. Velocity is progress/second. */
    release?: Readonly<{
        progress: number;
        velocity: number;
    }>;
    outcome?: 'completed' | 'cancelled';
    reason?: 'rejected' | 'error' | 'timeout';
}
export interface PredictiveBackOptions {
    /** Close the owned surface or navigate once. Return false to spring back after a guard rejects. */
    commit: (options: {
        animated: false;
    }) => boolean | void | Promise<boolean | void>;
    spring?: keyof typeof springs | Pick<Spring, 'duration' | 'bounce' | 'stiffness' | 'damping' | 'mass'>;
    enabled?: boolean;
    /** Mirror x and rotate when starting at the right edge. Default true. */
    mirrorX?: boolean;
    /** Maximum wait for commit, 1–10000 ms. Default 5000. Does not cancel the caller's promise. */
    commitTimeout?: number;
    /** Lifecycle only; no per-frame JavaScript notifications. */
    onState?: (event: PredictiveBackEvent) => void;
}
export interface PredictiveBack {
    /** Android 14+, attached view-tree dispatcher owner and the native plugin are required. */
    readonly supported: boolean;
    readonly state: PredictiveBackState;
    /** Read on demand, never pushed through JavaScript on each frame. */
    readonly progress: number;
    enabled: boolean;
    /** Accessible button/keyboard equivalent. Unsupported platforms call commit without motion. */
    back(): void;
    /** Rolls back a held gesture. An OS release already committed continues. */
    cancel(): void;
    dispose(): void;
}
/** Animate a dedicated surface with Android's system back gesture. Create after the view is attached. */
export declare function predictiveBack(view: View, values: PredictiveBackValues, options: PredictiveBackOptions): PredictiveBack;
//# sourceMappingURL=index.d.ts.map