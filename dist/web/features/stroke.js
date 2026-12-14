import { StrokeSurface } from '../stroke.js';
export function drawPath(runtime, target, options = {}) {
    runtime.assert();
    let drawing;
    drawing = new StrokeSurface(target, options, {
        document: runtime.document,
        now: () => runtime.now(),
        settings: () => ({
            timeScale: runtime.settings.timeScale,
            reducedMotion: runtime.reduced(),
        }),
        maxKeyframes: runtime.maxKeyframes,
        after: (ms, callback) => runtime.timers.after(ms, callback),
        remember: (animation) => runtime.rememberPlayback(animation),
        preference: (callback) => {
            runtime.preferenceListeners.add(callback);
            return () => runtime.preferenceListeners.delete(callback);
        },
        assert: () => runtime.assert(),
        forget: () => {
            if (runtime.paths.get(target) === drawing) {
                runtime.paths.delete(target);
                runtime.observe();
            }
        },
    }, runtime.paths.get(target));
    runtime.paths.set(target, drawing);
    runtime.observe();
    return drawing;
}
//# sourceMappingURL=stroke.js.map