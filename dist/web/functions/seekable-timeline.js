import { call, use } from '../engine.js';
import { seekableTimeline as seekableTimelineInSeekableTimeline } from '../features/seekable-timeline.js';
export function seekableTimeline(motion, ...args) {
    return use(motion, (runtime) => call(seekableTimelineInSeekableTimeline, runtime, args));
}
//# sourceMappingURL=seekable-timeline.js.map