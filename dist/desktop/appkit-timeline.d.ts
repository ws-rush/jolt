import { type DesktopValue } from './appkit-values.js';
import { type PlaybackAnimation } from '../core/playback.js';
import { type TimelineCue, type TimelineCueOptions } from '../core/timeline-cues.js';
import type { DesktopMotion, DesktopTransition, DesktopValues } from './finite.js';
export interface AppKitTimelineStep {
    owner: DesktopMotion;
    at?: number;
    keyframes: DesktopValues;
    transition?: DesktopTransition;
}
export declare function seekableTimeline(steps: readonly AppKitTimelineStep[], options?: {
    paused?: boolean;
    onProgress?: (progress: number) => void;
}): PlaybackAnimation & {
    dispose(): void;
    readonly progressValue: DesktopValue;
    seek(ms: number): void;
};
export declare function withTimelineCues(animation: PlaybackAnimation, cues: readonly TimelineCue[], options?: TimelineCueOptions): import("../timeline-cues.js").CuedTimeline;
//# sourceMappingURL=appkit-timeline.d.ts.map