import type { PlayableAnimation } from './sequence.js';
export type CueResource = (() => void) | {
    dispose(): void;
} | {
    stop(): void;
};
export interface CueEffects {
    add<T extends CueResource>(resource: T): T;
    suspend(): void;
    resume(): void;
    reset(): void;
    dispose(): void;
}
export interface CueHost {
    timeScale: number;
    reduced(): boolean;
    after(ms: number, callback: () => void): () => void;
    scope(): CueEffects;
}
export interface TimelineCue {
    name: string;
    /** Logical milliseconds, before configure({ timeScale }). */
    at: number;
    effect(event: {
        name: string;
        pass: number;
        lateBy: number;
    }): CueResource | void;
    /** Explicit passes; cues do not infer repeats from individual visual tracks. */
    repeat?: {
        every: number;
        count: number;
        reverse?: boolean;
    };
}
export interface TimelineCueOptions {
    /** Drop stale side effects by default. JavaScript cues cannot run during a JS stall. */
    late?: 'skip' | 'catch-up';
    /** Logical milliseconds; default 50. */
    tolerance?: number;
    onError?: (error: unknown, name: string) => void;
}
export interface CuedTimeline extends PlayableAnimation {
    /** Available only when the wrapped scene supports seeking. Seeking never fires cues. */
    progress: number;
    /** Cancel visuals, pending cues and active effects together. */
    dispose(): void;
}
/** Own an existing Jolt timeline/playback and schedule named effects from its native clock. */
export declare function createTimelineCues(animation: PlayableAnimation, cues: readonly TimelineCue[], options: TimelineCueOptions, host: CueHost): CuedTimeline;
//# sourceMappingURL=timeline-cues.d.ts.map