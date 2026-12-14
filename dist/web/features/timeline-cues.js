import { createTimelineCues, } from '../../core/timeline-cues.js';
export function withTimelineCues(runtime, animation, cues, options = {}) {
    runtime.assert();
    if (!runtime.playbacks.has(animation))
        throw new TypeError(process.env.NODE_ENV !== 'production' ? 'Expected a playback handle from this runtime.' : joltErrorCode("JO5S5FN"));
    const controller = createTimelineCues(animation, cues, options, {
        timeScale: runtime.settings.timeScale,
        reduced: () => runtime.reduced(),
        after: (ms, callback) => runtime.timers.after(ms, callback),
        scope: () => runtime.scope(),
    });
    runtime.groups.add(controller);
    let held = false;
    const visibility = () => {
        if (runtime.document.hidden && !controller.paused) {
            held = true;
            controller.pause();
        }
        else if (!runtime.document.hidden && held) {
            held = false;
            controller.play();
        }
    };
    runtime.groupVisibility.add(visibility);
    visibility();
    const done = () => {
        runtime.groups.delete(controller);
        runtime.groupVisibility.delete(visibility);
    };
    void controller.finished.then(done, done);
    return controller;
}
import { errorCode as joltErrorCode } from '../../core/error-code.js'
//# sourceMappingURL=timeline-cues.js.map