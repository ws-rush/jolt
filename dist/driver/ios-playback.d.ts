import type { Track } from '../track.js';
/** Each CAAnimation owns its clock; the view and its children keep their speed. */
export declare function iosPlayback(track: Track, startedAt: number): {
    elapsed: () => number;
    readonly controlled: boolean;
    readonly paused: boolean;
    /** Start of the track in media time while playing; `elapsed` follows from it. */
    beginTime: () => number;
    control(time: number, hold: boolean): void;
    configure(animation: CAKeyframeAnimation, layer: CALayer): void;
};
//# sourceMappingURL=ios-playback.d.ts.map