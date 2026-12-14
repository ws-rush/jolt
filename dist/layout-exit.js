import { isIOS } from '@nativescript/core';
import { capture } from './shared-layout/native.js';
import { createTrack } from './track.js';
import { resolveTransition } from './transition.js';
let factory;
/** Test adapter; production uses the same bounded native snapshot implementation as shared transitions. */
export function setExitCaptureDriver(value) {
    factory = value;
}
export function requireExitCapture() {
    if (factory)
        return;
    if (isIOS
        ? typeof JoltSharedLayoutFlight === 'undefined'
        : typeof org === 'undefined' ||
            typeof org.rafaelaugusto?.jolt?.SharedLayoutFlight !== 'function')
        throw new Error(process.env.NODE_ENV !== 'production' ? 'Layout exits need rebuilt Jolt native classes.' : joltErrorCode("JFUMIEV"));
}
const leaving = new WeakMap();
export function captureExit(view, budget) {
    leaving.get(view)?.dispose();
    const flight = factory
        ? factory(view, budget)
        : capture(view, true, typeof view.borderRadius === 'number' ? view.borderRadius : 0, budget);
    if (!flight)
        return;
    flight.prepareExit?.();
    let ended = false, settle;
    const dispose = () => {
        if (ended)
            return;
        ended = true;
        view.off('loaded', dispose);
        flight.dispose();
        settle?.(false);
        if (leaving.get(view) === result)
            leaving.delete(view);
    };
    const result = {
        pixels: () => flight.pixels(),
        dispose,
        play(exit, transition) {
            let resolve;
            const finished = new Promise((done) => (resolve = done));
            settle = resolve;
            const handle = { finished, stop: dispose, then: finished.then.bind(finished) };
            if (ended) {
                resolve(false);
                return handle;
            }
            const { pose } = JSON.parse(flight.state());
            const target = [
                pose[0] + exit.x + (pose[2] * (1 - exit.scale)) / 2,
                pose[1] + exit.y + (pose[3] * (1 - exit.scale)) / 2,
                pose[2] * exit.scale,
                pose[3] * exit.scale,
                pose[4] * exit.scale,
                1 - exit.opacity,
            ];
            const tracks = target.map((value, i) => {
                const property = i === 5 ? 'opacity' : 'x';
                const track = createTrack(property, [pose[i] ?? 0, value], resolveTransition(transition, property, 2), 0);
                if (!Number.isFinite(track.end) || track.end > 30000)
                    throw new RangeError(process.env.NODE_ENV !== 'production' ? 'Layout exits must finish within 30 seconds.' : joltErrorCode("J7HJ3AH"));
                const times = track.times.map((t) => track.delay + t * track.duration), values = [...track.values];
                if (track.delay) {
                    times.unshift(0);
                    values.unshift(values[0]);
                }
                return { times, values };
            });
            flight.play(JSON.stringify({ tracks }), (completed) => {
                settle = undefined;
                dispose();
                resolve(completed);
            });
            return handle;
        },
    };
    view.on('loaded', dispose);
    leaving.set(view, result);
    return result;
}
/** Scoped to this host and layout pass. Capture immediately before Core unloads/tears down a removed view. */
export function watchRemovals(host, remove) {
    const target = host;
    const original = target._removeView, descriptor = Object.getOwnPropertyDescriptor(target, '_removeView');
    if (typeof original !== 'function')
        throw new TypeError(process.env.NODE_ENV !== 'production' ? 'Exit animations need a NativeScript layout container.' : joltErrorCode("JBJM3VW"));
    const intercept = function (view) {
        remove(view);
        return original.call(this, view);
    };
    target._removeView = intercept;
    return () => {
        if (target._removeView !== intercept)
            return;
        if (descriptor)
            Object.defineProperty(target, '_removeView', descriptor);
        else
            delete target._removeView;
    };
}
import { errorCode as joltErrorCode } from './core/error-code.js'
//# sourceMappingURL=layout-exit.js.map