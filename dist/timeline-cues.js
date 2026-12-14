import { timeScale, reducedMotion } from './config.js';
import { getDriver } from './driver/index.js';
import { motionScope } from './motion-scope.js';
import { createTimelineCues, } from './core/timeline-cues.js';
/** Own a timeline and its named effects, scheduled from the same playback clock. */
export function withTimelineCues(animation, cues, options = {}) {
    const driver = getDriver();
    return createTimelineCues(animation, cues, options, {
        timeScale: timeScale(),
        reduced: reducedMotion,
        after: (ms, callback) => driver.after(ms, callback),
        scope: motionScope,
    });
}
//# sourceMappingURL=timeline-cues.js.map