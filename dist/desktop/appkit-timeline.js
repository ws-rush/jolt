import { motionValue } from './appkit-values.js';
import { appKitTimeScale } from './appkit-clock.js';
import { createTrack } from '../core/track.js';
import { resolveTransition } from '../core/transition.js';
import { createClock, registerPlayback, validateProgress, } from '../core/playback.js';
import { createTimelineCues, } from '../core/timeline-cues.js';
import { onDisplayFrame, reducedMotion, watchWindow } from './appkit-clock.js';
export function seekableTimeline(steps, options = {}) {
    if (!steps.length)
        throw new TypeError(process.env.NODE_ENV !== 'production' ? 'Timeline needs at least one owner.' : joltErrorCode("JVONLH8"));
    const tracks = [];
    const claimed = new Map();
    for (const { owner, at = 0, keyframes, transition = {} } of steps) {
        if (!Number.isFinite(at) || at < 0 || transition.repeat === Infinity)
            throw new RangeError(process.env.NODE_ENV !== 'production' ? 'Seekable steps need a finite start and repeat count.' : joltErrorCode("JEQ74MJ"));
        let keys = claimed.get(owner);
        if (!keys)
            claimed.set(owner, (keys = new Set()));
        for (const [key, input] of Object.entries(keyframes)) {
            const axes = key === 'scale' ? ['scaleX', 'scaleY'] : [key];
            for (const property of axes) {
                if (keys.has(property))
                    throw new Error('Duplicate timeline property ' + property);
                keys.add(property);
                const current = owner.read(property);
                const frames = typeof input === 'number' ? [current, input] : input.map((v) => v ?? current);
                if (frames.length < 2 || !frames.every(Number.isFinite))
                    throw new RangeError(process.env.NODE_ENV !== 'production' ? 'Expected finite timeline keyframes.' : joltErrorCode("JL22OCW"));
                const track = createTrack(property, frames, resolveTransition({ ...transition, delay: at + (transition.delay ?? 0) }, property, frames.length), 0, { timeScale: appKitTimeScale(), reducedMotion: owner.reducedMotion });
                tracks.push({ owner, track });
            }
        }
    }
    const duration = Math.max(0, ...tracks.map(({ track }) => track.end));
    const progressValue = motionValue(duration ? 0 : 1);
    const clock = createClock(() => performance.now());
    let paused = Boolean(options.paused), visible = true, settled = false, completed = false, notify = () => { };
    let release, unwatch;
    let resolve;
    const finished = new Promise((r) => {
        resolve = r;
    });
    const bindings = [], listeners = new Set();
    const time = () => Math.max(0, Math.min(duration, clock.time()));
    const progress = () => (duration ? time() / duration : 1);
    function render() {
        for (const listener of listeners)
            listener();
        progressValue.set(progress());
        options.onProgress?.(progress());
    }
    function finish(done) {
        if (settled)
            return;
        settled = true;
        completed = done;
        release?.();
        release = undefined;
        unwatch?.();
        clock.pause();
        for (const off of bindings)
            off();
        progressValue.dispose();
        notify();
        resolve(done);
    }
    function tick() {
        render();
        if (time() >= duration)
            finish(true);
    }
    function activity() {
        if (settled)
            return;
        if (paused || !visible) {
            clock.pause();
            release?.();
            release = undefined;
        }
        else if (!release) {
            clock.play();
            release = onDisplayFrame(steps[0].owner.target, tick);
        }
        notify();
    }
    const animation = {
        progressValue,
        seek(ms) {
            if (!Number.isFinite(ms) || ms < 0 || ms > duration)
                throw new RangeError(process.env.NODE_ENV !== 'production' ? 'Seek must be within the timeline duration.' : joltErrorCode("J3URJ2A"));
            animation.progress = duration ? ms / duration : 1;
        },
        finished,
        then: (ok, fail) => finished.then(ok, fail),
        duration,
        get paused() {
            return paused || !visible;
        },
        get progress() {
            return progress();
        },
        set progress(v) {
            validateProgress(v, duration);
            if (!settled) {
                clock.seek(v * duration);
                render();
                notify();
            }
        },
        pause() {
            paused = true;
            activity();
        },
        play() {
            paused = false;
            activity();
        },
        stop() {
            finish(false);
        },
        dispose() {
            finish(false);
        },
    };
    notify = registerPlayback(animation, () => ({
        time: time(),
        duration,
        paused: animation.paused,
        ready: true,
        settled,
        completed,
    }));
    try {
        clock.pause();
        clock.seek(0);
        for (const { owner, track } of tracks) {
            const get = () => track.valueAt(time());
            bindings.push(owner.bind({
                [track.property]: {
                    get,
                    subscribe(cb) {
                        listeners.add(cb);
                        return () => {
                            listeners.delete(cb);
                        };
                    },
                },
            }));
        }
        unwatch = watchWindow(steps[0].owner.target, (next) => {
            visible = next;
            activity();
        });
        activity();
    }
    catch (error) {
        finish(false);
        throw error;
    }
    return animation;
}
export function withTimelineCues(animation, cues, options = {}) {
    return createTimelineCues(animation, cues, options, {
        timeScale: appKitTimeScale(),
        reduced: reducedMotion,
        after(ms, cb) {
            const timer = setTimeout(cb, ms);
            return () => clearTimeout(timer);
        },
        scope() {
            const active = new Set(), resume = new Set();
            function reset() {
                for (const res of active) {
                    if (typeof res === 'function')
                        res();
                    else if ('dispose' in res)
                        res.dispose();
                    else
                        res.stop();
                }
                active.clear();
                resume.clear();
            }
            return {
                add(res) {
                    active.add(res);
                    return res;
                },
                suspend() {
                    for (const res of active) {
                        if (typeof res === 'object' && 'pause' in res && 'play' in res) {
                            const handle = res;
                            if (!handle.paused) {
                                handle.pause();
                                resume.add(handle);
                            }
                        }
                    }
                },
                resume() {
                    for (const handle of resume)
                        handle.play();
                    resume.clear();
                },
                reset,
                dispose: reset,
            };
        },
    });
}
import { errorCode as joltErrorCode } from '../core/error-code.js'
//# sourceMappingURL=appkit-timeline.js.map