import type { Animation } from './playback.js';
export interface AudioPlayback extends Animation {
    readonly duration: number | undefined;
    readonly paused: boolean;
    pause(): void;
    play(): void;
    dispose(): void;
}
export interface AudioCueOptions {
    volume?: number;
    muted?: boolean;
    onError?: (error: unknown) => void;
}
export interface AudioCue {
    /** Preparation failures resolve false; they never reject visual timelines. */
    readonly ready: Promise<boolean>;
    readonly status: 'loading' | 'ready' | 'failed' | 'disposed';
    readonly duration: number | undefined;
    readonly suspended: boolean;
    volume: number;
    muted: boolean;
    /** One voice per cue. A new play replaces the preceding voice; play on a handle resumes. */
    play(): AudioPlayback;
    stop(): void;
    suspend(): void;
    resume(): void;
    dispose(): void;
}
export interface AudioAdapter {
    load(ready: (duration: number) => void, fail: (error: unknown) => void): void;
    start(complete: () => void, fail: (error: unknown) => void): void | Promise<void>;
    pause(): void;
    stop(): void;
    volume(value: number): void;
    dispose(): void;
}
/** Boundary callbacks only: the audio backend owns its playback clock. */
export declare function createAudioCue(adapter: AudioAdapter, options?: AudioCueOptions): AudioCue;
//# sourceMappingURL=audio.d.ts.map