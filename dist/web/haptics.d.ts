import { type HapticOptions, type HapticStyle } from '../core/haptic.js';
import { type PlaybackAnimation } from '../core/playback.js';
import type { Track } from '../core/track.js';
import type { EffectHost } from './effect.js';
export type HapticHost = Pick<EffectHost, 'document' | 'reduced' | 'after' | 'visibility'>;
export type { Haptic, HapticStyle, HapticOptions } from '../core/haptic.js';
export interface WebHapticResult {
    readonly backend: 'vibration' | 'none';
    /** Requested means the browser accepted a request, never proof of tactile output. */
    readonly status: 'requested' | 'unavailable' | 'blocked' | 'disabled';
}
export declare function requestHaptic(style: HapticStyle, host: Pick<HapticHost, 'document' | 'reduced'>): WebHapticResult;
/** Boundary timers follow the visual playback clock. Seeking never replays old cues. */
export declare function animationHaptics(animation: PlaybackAnimation, tracks: readonly Track[], options: HapticOptions, host: HapticHost, active: () => boolean): {
    cancel: () => void;
    seek: (time: number) => void;
} | undefined;
//# sourceMappingURL=haptics.d.ts.map