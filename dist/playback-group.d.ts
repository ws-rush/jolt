import { type ViewAnimation } from './engine.js';
import { type PlaybackAnimation } from './playback.js';
/** Staggered views share a finite time range. Shorter children remain seekable
 * until the whole group settles, unless another animation has taken ownership. */
export declare function playbackGroup(children: readonly ViewAnimation[]): PlaybackAnimation;
//# sourceMappingURL=playback-group.d.ts.map