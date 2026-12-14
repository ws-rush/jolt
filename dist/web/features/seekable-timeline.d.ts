import { type WebRuntime } from '../runtime.js';
import { type WebSeekableStep, type WebSceneOptions } from '../scene.js';
import { type PlaybackAnimation } from '../types.js';
export declare function seekableTimeline(runtime: WebRuntime, steps: readonly WebSeekableStep[], options?: WebSceneOptions): PlaybackAnimation & {
    readonly ready: Promise<void>;
};
//# sourceMappingURL=seekable-timeline.d.ts.map