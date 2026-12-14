import { call, use } from '../engine.js';
import { withTimelineCues as withTimelineCuesInTimelineCues } from '../features/timeline-cues.js';
export function withTimelineCues(motion, ...args) {
    return use(motion, (runtime) => call(withTimelineCuesInTimelineCues, runtime, args));
}
//# sourceMappingURL=timeline-cues.js.map