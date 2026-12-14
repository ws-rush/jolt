import { resolveHaptic } from '../core/haptic.js';
import { playbackSource } from '../core/playback.js';
export function requestHaptic(style, host) {
    if (!resolveHaptic(style))
        throw new TypeError(process.env.NODE_ENV !== 'production' ? 'A haptic request needs an impact style.' : joltErrorCode("JH7JHW9"));
    const view = host.document.defaultView, navigator = view.navigator;
    const backend = typeof navigator.vibrate === 'function' ? 'vibration' : 'none';
    if (backend === 'none')
        return { backend, status: 'unavailable' };
    if (host.reduced())
        return { backend, status: 'disabled' };
    if (host.document.hidden || !navigator.userActivation?.hasBeenActive)
        return { backend, status: 'blocked' };
    try {
        // These are short duration hints, not native impact intensity equivalents.
        return {
            backend,
            status: navigator.vibrate({ light: 10, medium: 20, heavy: 30 }[style])
                ? 'requested'
                : 'blocked',
        };
    }
    catch {
        return { backend, status: 'blocked' };
    }
}
/** Boundary timers follow the visual playback clock. Seeking never replays old cues. */
export function animationHaptics(animation, tracks, options, host, active) {
    const moving = tracks.filter((t) => t.duration > 0 && t.values.some((v) => v !== t.values[0]));
    if (!moving.length || !Number.isFinite(animation.duration) || host.document.hidden)
        return;
    const delay = Math.min(...moving.map((t) => t.delay)), end = animation.duration;
    const offsets = options.times?.map((t) => delay + (end - delay) * t) ?? [
        Math.max(...moving.map((t) => t.arrival)),
    ];
    const source = playbackSource(animation);
    let next = 0, ended = false, timer;
    let off = () => { };
    let visibility = () => { };
    const cancel = () => {
        ended = true;
        timer?.();
        off();
        visibility();
    };
    const skip = (time) => {
        while (next < offsets.length && offsets[next] <= time)
            next++;
    };
    const fire = (time) => {
        while (next < offsets.length && offsets[next] <= time + 0.5) {
            const offset = offsets[next++];
            if (time - offset <= 100 && active())
                requestHaptic(options.style, host);
        }
    };
    const sync = () => {
        timer?.();
        timer = undefined;
        if (ended)
            return;
        const state = source.read();
        if (!active())
            return cancel();
        if (state.settled) {
            if (state.completed)
                fire(end);
            return cancel();
        }
        if (!state.ready || state.paused)
            return;
        if (next >= offsets.length)
            return cancel();
        timer = host.after(Math.max(1, offsets[next] - state.time), () => {
            fire(source.read().time);
            sync();
        });
    };
    off = source.subscribe(sync);
    visibility = host.visibility(() => {
        if (host.document.hidden)
            cancel();
    });
    sync();
    return { cancel, seek: skip };
}
import { errorCode as joltErrorCode } from '../core/error-code.js'
//# sourceMappingURL=haptics.js.map