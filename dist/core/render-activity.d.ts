import { type Animation } from './playback.js';
/** Receives demand only. The application combines this with its own renderer policy. */
export interface RenderActivityAdapter {
    change(active: boolean): void;
    /** Draw a final/seeked frame even when continuous rendering has just stopped. */
    redraw(): void;
}
export interface RenderActivity {
    readonly active: boolean;
    readonly disposed: boolean;
    readonly suspended: boolean;
    readonly size: number;
    /** Borrow playback; removing this observation does not stop the animation. */
    track(animation: Animation): () => void;
    /** Explicit ongoing work, including application simulation or continuous input. */
    hold(): () => void;
    /** Independent owner sharing the same renderer, bounded by this parent's lifetime. */
    scope(): RenderActivity;
    suspend(): void;
    resume(): void;
    dispose(): void;
}
export interface ActivityHost {
    hidden(): boolean;
    visibility(change: () => void): () => void;
    error(error: unknown): void;
    disposed?(): void;
}
/** Shared native/browser ownership; no timers or frame sampling. Delays reserve demand. */
export declare function createRenderActivity(adapter: RenderActivityAdapter, host: ActivityHost): RenderActivity;
//# sourceMappingURL=render-activity.d.ts.map