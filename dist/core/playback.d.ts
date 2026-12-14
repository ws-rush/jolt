export interface Animation extends PromiseLike<boolean> {
    /**
     * Resolves with `true` once the animation played to the end, or with `false`
     * if it was stopped, superseded or skipped.
     * Playback cancellation never rejects; sequences can reject setup/callback errors.
     */
    readonly finished: Promise<boolean>;
    /** Stops playback. Each effect documents whether it preserves or restores its visual state. */
    stop(): void;
}
/** A one-shot effect that can be held where it is and continued. */
export interface PausableAnimation extends Animation {
    /** Holds the effect in place. A settled effect stays settled. */
    pause(): void;
    play(): void;
    readonly paused: boolean;
}
/** Controls returned by animate() and decay(). Effects expose the base Animation. */
export interface PlaybackAnimation extends Animation {
    /** Pauses only the properties owned by this animation. */
    pause(): void;
    /** Continues from the current position. Completed/stopped animations remain terminal. */
    play(): void;
    readonly paused: boolean;
    /** Total milliseconds, including delays and repeats. Infinity for endless loops. */
    readonly duration: number;
    /** Finite timeline position, from 0 to 1. Seeking preserves the playing/paused state. */
    progress: number;
}
export type PlaybackCommand = 'pause' | 'play' | 'seek';
export interface PlaybackClock {
    time(): number;
    pause(): void;
    play(): void;
    seek(ms: number): void;
    cancel(): void;
}
/** Boundary notifications, never frame callbacks. Consumers sample this same clock. */
export interface PlaybackState {
    readonly position?: number;
    readonly time: number;
    readonly duration: number;
    readonly paused: boolean;
    readonly ready: boolean;
    readonly settled: boolean;
    readonly completed: boolean;
}
/** Read only on user commands; there is no frame loop in JavaScript. */
export declare function createClock(now: () => number, initial?: number): PlaybackClock;
export declare function validateProgress(value: number, duration: number): void;
export declare function registerPlayback(animation: Animation, read: () => PlaybackState): () => void;
export declare function playbackSource(animation: Animation): {
    read: () => PlaybackState;
    subscribe(listener: () => void): () => void;
};
//# sourceMappingURL=playback.d.ts.map