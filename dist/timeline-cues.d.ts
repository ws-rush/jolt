import type { PlayableAnimation } from './sequence.js';
import { type TimelineCue, type TimelineCueOptions } from './core/timeline-cues.js';
export type { TimelineCue, TimelineCueOptions, CuedTimeline, } from './core/timeline-cues.js';
/** Own a timeline and its named effects, scheduled from the same playback clock. */
export declare function withTimelineCues(animation: PlayableAnimation, cues: readonly TimelineCue[], options?: TimelineCueOptions): import("./timeline-cues.js").CuedTimeline;
//# sourceMappingURL=timeline-cues.d.ts.map