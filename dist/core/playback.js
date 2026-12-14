/** Read only on user commands; there is no frame loop in JavaScript. */
export function createClock(now, initial = 0) {
    let offset = initial;
    let anchor = now();
    let paused = false;
    const time = () => offset + (paused ? 0 : now() - anchor);
    return {
        time,
        pause() {
            offset = time();
            paused = true;
        },
        play() {
            if (paused) {
                anchor = now();
                paused = false;
            }
        },
        seek(ms) {
            offset = ms;
            anchor = now();
        },
        cancel() {
            offset = time();
            paused = true;
        },
    };
}
export function validateProgress(value, duration) {
    if (!Number.isFinite(value) || value < 0 || value > 1)
        throw new RangeError(process.env.NODE_ENV !== 'production' ? 'Animation progress must be between 0 and 1.' : joltErrorCode("J5VQ6NU"));
    if (!Number.isFinite(duration))
        throw new RangeError(process.env.NODE_ENV !== 'production' ? 'Progress requires a finite animation; endless loops can pause and play.' : joltErrorCode("JP044MP"));
}
const sources = new WeakMap();
export function registerPlayback(animation, read) {
    const source = { read, listeners: new Set() };
    sources.set(animation, source);
    return () => {
        for (const listener of [...source.listeners])
            listener();
    };
}
export function playbackSource(animation) {
    const source = sources.get(animation);
    if (!source)
        throw new TypeError(process.env.NODE_ENV !== 'production' ? 'This animation does not expose a playback clock.' : joltErrorCode("JXIRBQN"));
    return {
        read: source.read,
        subscribe(listener) {
            source.listeners.add(listener);
            return () => {
                source.listeners.delete(listener);
            };
        },
    };
}
import { errorCode as joltErrorCode } from './error-code.js'
//# sourceMappingURL=playback.js.map