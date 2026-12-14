import type { Track } from '../track.js';
import type { PlaybackClock, PlaybackCommand } from '../playback.js';
export interface AndroidPlayback {
    cancel(): void;
    elapsed(): number;
    control(elapsed: number, paused: boolean, command?: PlaybackCommand): void;
}
/** Reuse native keyframes when seeking, including rewinding into a start delay. */
export declare function androidPlayback(animator: android.animation.ValueAnimator, track: Track, onEnd: () => void, onStart?: () => void, onRelease?: () => void): AndroidPlayback;
/** Share one native clock among active animations. Pause it when every owner
 * is paused, and dispose it when the last owner settles. No frame callbacks. */
export declare function androidClockFactory(): (_duration: number) => PlaybackClock;
//# sourceMappingURL=android-playback.d.ts.map