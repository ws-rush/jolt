import { getDriver } from './driver/index.js';
import { setFrameRatePolicy } from './frame-rate.js';
const settings = {
    timeScale: 1,
    reducedMotion: 'user',
};
const listeners = new Set();
let reported = false;
let unwatch;
const preferences = ['user', 'always', 'never'];
const frameRates = ['maximum', 'motion'];
/**
 * Global settings, applied to animations that start after the call.
 *
 * ```ts
 * configure({ timeScale: 0.2 }) // tune a spring in slow motion
 * configure({ reducedMotion: 'always' }) // check the reduced layout
 * configure({ frameRate: 'motion' }) // slow loops and fades ask for 60 or 30 Hz
 * ```
 */
export function configure(options) {
    if (options === null || typeof options !== 'object')
        throw new TypeError(process.env.NODE_ENV !== 'production' ? 'configure() takes an options object.' : joltErrorCode("JRG365I"));
    const { timeScale, reducedMotion, frameRate } = options;
    if (timeScale !== undefined && (!Number.isFinite(timeScale) || timeScale <= 0))
        throw new RangeError(process.env.NODE_ENV !== 'production' ? `Time scale must be a positive finite number, got ${timeScale}.` : joltErrorCode("JL4TVEK"));
    if (reducedMotion !== undefined && !preferences.includes(reducedMotion))
        throw new TypeError(process.env.NODE_ENV !== 'production' ? `Reduced motion must be 'user', 'always' or 'never', got ${String(reducedMotion)}.` : joltErrorCode("J88KOO4"));
    if (frameRate !== undefined && !frameRates.includes(frameRate))
        throw new TypeError(process.env.NODE_ENV !== 'production' ? `Frame rate must be 'maximum' or 'motion', got ${String(frameRate)}.` : joltErrorCode("JPM0MFT"));
    if (timeScale !== undefined)
        settings.timeScale = timeScale;
    if (frameRate !== undefined)
        setFrameRatePolicy(frameRate);
    if (reducedMotion !== undefined) {
        settings.reducedMotion = reducedMotion;
        changed();
    }
}
export function timeScale() {
    return settings.timeScale;
}
/** Whether motion is reduced right now. `user` asks the platform each time. */
export function reducedMotion() {
    if (settings.reducedMotion === 'user')
        return getDriver().reducedMotion?.() ?? false;
    return settings.reducedMotion === 'always';
}
/**
 * Calls back with the new value whenever `reducedMotion()` changes, from `configure()`
 * or the platform setting. Returns a cleanup function.
 *
 * ```ts
 * const off = onReducedMotion((reduced) => (illustration.visibility = reduced ? 'visible' : 'collapse'))
 * ```
 */
export function onReducedMotion(callback) {
    if (typeof callback !== 'function')
        throw new TypeError(process.env.NODE_ENV !== 'production' ? 'onReducedMotion() takes a callback.' : joltErrorCode("JUOUBCZ"));
    const listener = (reduced) => callback(reduced);
    if (listeners.size === 0) {
        reported = reducedMotion();
        unwatch = getDriver().watchReducedMotion?.(changed);
    }
    listeners.add(listener);
    return () => {
        if (!listeners.delete(listener) || listeners.size > 0)
            return;
        unwatch?.();
        unwatch = undefined;
    };
}
function changed() {
    if (listeners.size === 0)
        return;
    const reduced = reducedMotion();
    if (reduced === reported)
        return;
    reported = reduced;
    for (const listener of [...listeners])
        listener(reduced);
}
import { errorCode as joltErrorCode } from './core/error-code.js'
//# sourceMappingURL=config.js.map