/** Boundary callbacks only: the audio backend owns its playback clock. */
export function createAudioCue(adapter, options = {}) {
    const validVolume = (value) => {
        if (!Number.isFinite(value) || value < 0 || value > 1)
            throw new RangeError(process.env.NODE_ENV !== 'production' ? 'Audio volume must be between 0 and 1.' : joltErrorCode("JMER9QT"));
        return value;
    };
    let volume = validVolume(options.volume ?? 1), muted = options.muted ?? false;
    if (typeof muted !== 'boolean' ||
        (options.onError !== undefined && typeof options.onError !== 'function'))
        throw new TypeError(process.env.NODE_ENV !== 'production' ? 'Invalid audio cue options.' : joltErrorCode("JEDFR2R"));
    let status = 'loading', duration;
    let suspended = false, active;
    let readyResolve;
    const ready = new Promise((resolve) => {
        readyResolve = resolve;
    });
    const report = (error) => {
        try {
            options.onError?.(error);
        }
        catch {
            /* Visual work remains independent. */
        }
    };
    const attempt = (work) => {
        try {
            work();
        }
        catch (error) {
            report(error);
        }
    };
    const applyVolume = () => adapter.volume(muted ? 0 : volume);
    const cue = {
        ready,
        get status() {
            return status;
        },
        get duration() {
            return duration;
        },
        get suspended() {
            return suspended;
        },
        get volume() {
            return volume;
        },
        set volume(value) {
            volume = validVolume(value);
            if (status === 'ready')
                attempt(applyVolume);
        },
        get muted() {
            return muted;
        },
        set muted(value) {
            if (typeof value !== 'boolean')
                throw new TypeError(process.env.NODE_ENV !== 'production' ? 'Audio muted must be boolean.' : joltErrorCode("JT5X9K2"));
            muted = value;
            if (status === 'ready')
                attempt(applyVolume);
        },
        play() {
            active?.handle.stop();
            let resolve;
            const finished = new Promise((done) => {
                resolve = done;
            });
            let settled = false, paused = false, playing = false, generation = 0;
            const entry = {
                handle: undefined,
                resume: suspended,
                finish(completed) {
                    if (settled)
                        return;
                    settled = true;
                    generation++;
                    if (active === entry)
                        active = undefined;
                    playing = false;
                    resolve(completed);
                },
                begin() {
                    if (settled || paused || suspended || status !== 'ready' || playing)
                        return;
                    const token = ++generation;
                    const fail = (error) => {
                        if (settled || token !== generation)
                            return;
                        entry.finish(false);
                        attempt(() => adapter.stop());
                        report(error);
                    };
                    try {
                        applyVolume();
                        playing = true;
                        const pending = adapter.start(() => {
                            if (token === generation)
                                entry.finish(true);
                        }, fail);
                        if (pending)
                            void pending.catch(fail);
                    }
                    catch (error) {
                        fail(error);
                    }
                },
            };
            const handle = {
                finished,
                then: (fulfilled, rejected) => finished.then(fulfilled, rejected),
                get duration() {
                    return duration;
                },
                get paused() {
                    return paused || suspended;
                },
                pause() {
                    if (settled)
                        return;
                    entry.resume = false;
                    if (paused)
                        return;
                    paused = true;
                    if (playing) {
                        generation++;
                        playing = false;
                        try {
                            adapter.pause();
                        }
                        catch (error) {
                            entry.finish(false);
                            attempt(() => adapter.stop());
                            report(error);
                        }
                    }
                },
                play() {
                    if (!settled) {
                        paused = false;
                        entry.begin();
                    }
                },
                stop() {
                    if (settled)
                        return;
                    entry.finish(false);
                    if (status === 'ready')
                        attempt(() => adapter.stop());
                },
                dispose() {
                    handle.stop();
                },
            };
            entry.handle = handle;
            if (status === 'disposed' || status === 'failed')
                entry.finish(false);
            else {
                active = entry;
                entry.begin();
            }
            return handle;
        },
        stop() {
            active?.handle.stop();
        },
        suspend() {
            if (status === 'disposed' || suspended)
                return;
            const resume = active && !active.handle.paused;
            active?.handle.pause();
            suspended = true;
            if (active)
                active.resume = !!resume;
        },
        resume() {
            if (status === 'disposed' || !suspended)
                return;
            suspended = false;
            if (active?.resume) {
                active.resume = false;
                active.handle.play();
            }
        },
        dispose() {
            if (status === 'disposed')
                return;
            active?.handle.stop();
            status = 'disposed';
            readyResolve(false);
            attempt(() => adapter.dispose());
        },
    };
    const failed = (error) => {
        if (status === 'disposed' || status === 'failed')
            return;
        status = 'failed';
        report(error);
        active?.finish(false);
        readyResolve(false);
        attempt(() => adapter.dispose());
    };
    try {
        adapter.load((length) => {
            if (status !== 'loading')
                return;
            if (!Number.isFinite(length) || length <= 0) {
                failed(new RangeError(process.env.NODE_ENV !== 'production' ? 'Audio cues require a finite, nonempty clip.' : joltErrorCode("JN9V1HQ")));
                return;
            }
            duration = length;
            status = 'ready';
            try {
                applyVolume();
                readyResolve(true);
                active?.begin();
            }
            catch (error) {
                failed(error);
            }
        }, failed);
    }
    catch (error) {
        failed(error);
    }
    return cue;
}
import { errorCode as joltErrorCode } from './error-code.js'
//# sourceMappingURL=audio.js.map