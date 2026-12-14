import { call, use } from '../engine.js';
import { playbackProgress as playbackProgressInProgress } from '../features/progress.js';
export function playbackProgress(motion, ...args) {
    return use(motion, (runtime) => call(playbackProgressInProgress, runtime, args), true);
}
//# sourceMappingURL=progress.js.map