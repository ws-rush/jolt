import { Application } from '@nativescript/core';
import { toView } from './animate.js';
import { onReducedMotion, reducedMotion } from './config.js';
import { getDriver } from './driver/index.js';
import { createClock } from './playback.js';
import { createTrack } from './track.js';
import { resolveTransition, springs, } from './transition.js';
import { dimension, sizeLayout, } from './size-layout.js';
const owners = new WeakMap();
export function animateSize(target, dimensions, changeOrOptions, options) {
    const view = toView(target);
    if (!dimensions || typeof dimensions !== 'object' || Array.isArray(dimensions))
        throw new TypeError(process.env.NODE_ENV !== 'production' ? 'animateSize takes a width/height object.' : joltErrorCode("J4K4427"));
    const axes = Object.keys(dimensions);
    if (!axes.length || axes.some((axis) => axis !== 'width' && axis !== 'height'))
        throw new TypeError(process.env.NODE_ENV !== 'production' ? 'animateSize needs width and/or height.' : joltErrorCode("JPAND2K"));
    for (const axis of axes)
        dimension(dimensions[axis], axis);
    const destination = { ...dimensions };
    const change = typeof changeOrOptions === 'function' ? changeOrOptions : undefined;
    if (change?.constructor.name === 'AsyncFunction')
        throw new TypeError(process.env.NODE_ENV !== 'production' ? 'animateSize changes must be synchronous.' : joltErrorCode("JSRBUCF"));
    const transition = normalize(change ? options : changeOrOptions);
    // Solve before ownership changes, including custom easing/physical-spring validation.
    const validation = createTrack('x', [0, 100], transition, 0);
    if (!Number.isFinite(validation.end) || !validation.values.every(Number.isFinite))
        throw new RangeError(process.env.NODE_ENV !== 'production' ? 'animateSize needs a finite curve with finite samples.' : joltErrorCode("J85CXL1"));
    const previous = owners.get(view);
    const driver = getDriver();
    const layout = sizeLayout(view, axes, previous?.axes, () => {
        const frame = driver.layoutFrame?.(view);
        if (frame)
            return { width: frame.width, height: frame.height };
        return view.getActualSize();
    });
    // Release the previous overlay only after every caller-supplied input was validated.
    const start = layout.read();
    const initialVelocity = previous?.velocity() ?? {};
    previous?.animation.stop({ restore: true });
    let resolve;
    let reject;
    const finished = new Promise((done, fail) => {
        resolve = done;
        reject = fail;
    });
    let settled = false;
    let paused = false;
    let initialized = false;
    let cancelFrame;
    let unwatch;
    let clock;
    let tracks = new Map();
    let endpoint;
    const cleanup = () => {
        cancelFrame?.();
        cancelFrame = undefined;
        clock?.cancel();
        clock = undefined;
        unwatch?.();
        layout.dispose();
        view.off('unloaded', unloaded);
        Application.off(Application.suspendEvent, unloaded);
        if (owners.get(view)?.animation === animation)
            owners.delete(view);
    };
    const finish = (success, error) => {
        if (settled)
            return;
        settled = true;
        cleanup();
        if (error !== undefined)
            reject(error);
        else
            resolve(success);
    };
    const complete = () => {
        layout.commit(destination);
        layout.layout();
        finish(true);
    };
    const stop = (restore = false) => {
        if (settled)
            return;
        layout.commit(restore ? undefined : layout.read());
        finish(false);
        view.requestLayout();
    };
    function unloaded() {
        stop(true);
    }
    const schedule = () => {
        if (!cancelFrame && !settled && !paused)
            cancelFrame = driver.frame(tick);
    };
    function tick() {
        cancelFrame = undefined;
        if (settled || paused)
            return;
        try {
            if (!view.isLoaded || view.visibility === 'collapse' || !view.nativeViewProtected) {
                stop(true);
                return;
            }
            const next = layout.measure(destination);
            if (settled)
                return;
            if (axes.some((axis) => !Number.isFinite(next[axis]) || next[axis] < 0))
                throw new Error(process.env.NODE_ENV !== 'production' ? 'animateSize measured an invalid native size.' : joltErrorCode("J7TOGO5"));
            if (reducedMotion()) {
                complete();
                return;
            }
            if (!initialized &&
                axes.every((axis) => Math.abs(next[axis] - start[axis]) < 0.5)) {
                complete();
                return;
            }
            const elapsed = clock?.time() ?? 0;
            if (!endpoint ||
                axes.some((axis) => Math.abs(next[axis] - endpoint[axis]) > 0.5)) {
                const from = initialized ? layout.read() : start;
                const fresh = new Map();
                for (const axis of axes)
                    fresh.set(axis, createTrack('x', [from[axis], next[axis]], initialized ? { ...transition, delay: 0 } : transition, tracks.get(axis)?.velocityAt(elapsed) ?? initialVelocity[axis] ?? 0));
                tracks = fresh;
                endpoint = next;
                clock?.cancel();
                const end = Math.max(...[...tracks.values()].map((track) => track.end));
                clock = driver.clock?.(end) ?? createClock(() => driver.now());
                initialized = true;
            }
            const time = clock.time();
            if ([...tracks.values()].every((track) => time >= track.end)) {
                complete();
                return;
            }
            const values = {};
            for (const [axis, track] of tracks)
                values[axis] = Math.max(0, track.valueAt(time));
            layout.write(values);
            layout.layout();
            if (settled)
                return;
            schedule();
        }
        catch (error) {
            layout.commit();
            view.requestLayout();
            finish(false, error);
        }
    }
    const animation = {
        finished,
        then: (done, fail) => finished.then(done, fail),
        get paused() {
            return paused;
        },
        stop: (options) => stop(options?.restore === true),
        pause() {
            if (settled || paused)
                return;
            paused = true;
            clock?.pause();
            cancelFrame?.();
            cancelFrame = undefined;
        },
        play() {
            if (settled || !paused)
                return;
            paused = false;
            clock?.play();
            schedule();
        },
    };
    owners.set(view, {
        animation,
        axes,
        velocity: () => Object.fromEntries([...tracks].map(([axis, track]) => [
            axis,
            paused ? 0 : track.velocityAt(clock?.time() ?? 0),
        ])),
    });
    try {
        layout.watch(() => stop(true));
        layout.write(start);
        view.on('unloaded', unloaded);
        Application.on(Application.suspendEvent, unloaded);
        unwatch = onReducedMotion((reduced) => {
            if (reduced && !settled) {
                try {
                    complete();
                }
                catch (error) {
                    finish(false, error);
                }
            }
        });
        const result = change?.();
        if (result && typeof result.then === 'function')
            throw new TypeError(process.env.NODE_ENV !== 'production' ? 'animateSize changes must be synchronous.' : joltErrorCode("JSRBUCF"));
        if (!view.isLoaded || view.visibility === 'collapse' || !layout.ready()) {
            layout.commit(destination);
            finish(false);
        }
        else
            schedule();
    }
    catch (error) {
        stop(true);
        throw error;
    }
    return animation;
}
function normalize(input) {
    if (typeof input === 'string') {
        if (!Object.hasOwn(springs, input))
            throw new TypeError(process.env.NODE_ENV !== 'production' ? `Unknown size spring "${input}".` : joltErrorCode("JHRVS89"));
        input = springs[input];
    }
    if (input !== undefined &&
        (!input || typeof input !== 'object' || Array.isArray(input)))
        throw new TypeError(process.env.NODE_ENV !== 'production' ? 'Invalid animateSize options.' : joltErrorCode("JXI0FKE"));
    const allowed = new Set([
        'type',
        'duration',
        'ease',
        'stiffness',
        'damping',
        'mass',
        'bounce',
        'velocity',
        'delay',
    ]);
    for (const [key, value] of Object.entries(input ?? {})) {
        if (!allowed.has(key))
            throw new TypeError(process.env.NODE_ENV !== 'production' ? `Unsupported animateSize option "${key}"; repeat and seek are not supported.` : joltErrorCode("JJKS1S1"));
        if (value === undefined)
            continue;
        if (key !== 'type' &&
            key !== 'ease' &&
            (typeof value !== 'number' || !Number.isFinite(value)))
            throw new RangeError(process.env.NODE_ENV !== 'production' ? `animateSize ${key} must be finite.` : joltErrorCode("JU557ZA"));
        if (key === 'type' && value !== 'spring' && value !== 'tween')
            throw new TypeError(process.env.NODE_ENV !== 'production' ? 'Invalid size transition type.' : joltErrorCode("JFRZ4TY"));
        if (typeof value === 'number') {
            if (['duration', 'delay', 'damping'].includes(key) && value < 0)
                throw new RangeError(process.env.NODE_ENV !== 'production' ? `${key} must be nonnegative.` : joltErrorCode("JYAJPVF"));
            if (['mass', 'stiffness'].includes(key) && value <= 0)
                throw new RangeError(process.env.NODE_ENV !== 'production' ? `${key} must be positive.` : joltErrorCode("JF4GAJC"));
            if (key === 'bounce' && (value < -1 || value > 1))
                throw new RangeError(process.env.NODE_ENV !== 'production' ? 'bounce must be between -1 and 1.' : joltErrorCode("J4CIOSP"));
        }
    }
    const resolved = resolveTransition(input ?? {}, 'x', 2);
    if (resolved.curve.type === 'spring' &&
        input?.duration === 0 &&
        !('stiffness' in input || 'damping' in input || 'mass' in input))
        throw new RangeError(process.env.NODE_ENV !== 'production' ? 'Use a zero-duration tween for immediate sizing.' : joltErrorCode("JP4E2TN"));
    return resolved;
}
import { errorCode as joltErrorCode } from './core/error-code.js'
//# sourceMappingURL=size.js.map