import { type Animation, type PlaybackClock } from './playback.js';
export type SequencePosition = number | '<' | `${'+' | '-'}${number}`;
export interface PlayableAnimation extends Animation {
    pause(): void;
    play(): void;
    readonly paused: boolean;
    readonly duration?: number;
}
export interface TimelineAnimation extends PlayableAnimation {
    readonly duration: number | undefined;
}
export interface SequenceHost {
    driver: {
        now(): number;
        after(ms: number, callback: () => void): () => void;
        clock?(duration: number): PlaybackClock;
    };
    slowdown: number;
    active?(): boolean;
    cancelled?(): boolean;
}
export interface PreparedStep {
    step: () => Animation;
    position: Position;
}
/** Platform adapters resolve targets/initial values; scheduling semantics live here. */
export declare function composePrepared(prepared: readonly PreparedStep[], controlled: boolean, host: SequenceHost): Animation;
export type Position = number | '<' | {
    offset: number;
} | undefined;
export declare function parsePosition(at: SequencePosition | undefined): Position;
//# sourceMappingURL=sequence.d.ts.map