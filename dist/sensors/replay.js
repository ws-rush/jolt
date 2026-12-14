export function nativeSensorReplays(control) {
    let current;
    return {
        refresh() {
            current?.refresh();
        },
        dispose() {
            current?.abandon();
            current = undefined;
        },
        replay(trace, options) {
            // Replacing the trace does not briefly subscribe to hardware between replays.
            current?.abandon();
            const manual = options.manual === true;
            let ended = false;
            let state = { time: 0, duration: 0, paused: true, finished: null };
            let resolve;
            const finished = new Promise((done) => {
                resolve = done;
            });
            const finish = (completed) => {
                if (ended)
                    return;
                ended = true;
                resolve(completed);
            };
            const refresh = () => {
                if (ended)
                    return;
                state = control.state();
                if (state.finished !== null)
                    finish(state.finished);
            };
            const stop = () => {
                refresh();
                if (ended)
                    return;
                // A status callback can start a replacement during stop(). Preserve this
                // handle's final state before allowing native callbacks to reenter JS.
                finish(false);
                control.stop();
            };
            current = {
                refresh,
                abandon() {
                    refresh();
                    finish(false);
                },
            };
            try {
                control.begin(trace, manual);
                refresh();
            }
            catch (error) {
                finish(false);
                throw error;
            }
            return {
                finished,
                get paused() {
                    refresh();
                    return state.paused;
                },
                get disposed() {
                    refresh();
                    return ended;
                },
                get time() {
                    refresh();
                    return state.time;
                },
                get duration() {
                    refresh();
                    return state.duration;
                },
                advanceTo(at) {
                    refresh();
                    if (!manual)
                        throw new Error(process.env.NODE_ENV !== 'production' ? 'advanceTo requires manual replay.' : joltErrorCode("J11AFK9"));
                    if (ended)
                        throw new Error(process.env.NODE_ENV !== 'production' ? 'Replay has finished.' : joltErrorCode("JORFWGE"));
                    if (!Number.isFinite(at) || at < state.time || at > state.duration)
                        throw new RangeError(process.env.NODE_ENV !== 'production' ? 'Replay time must increase within its duration.' : joltErrorCode("JDGSMQZ"));
                    if (state.paused)
                        throw new Error(process.env.NODE_ENV !== 'production' ? 'Replay is paused or has no active sensor consumers.' : joltErrorCode("J9PMGFL"));
                    control.advance(at);
                    refresh();
                },
                pause() {
                    refresh();
                    if (!ended) {
                        control.pause();
                        refresh();
                    }
                },
                play() {
                    refresh();
                    if (!ended) {
                        control.play();
                        refresh();
                    }
                },
                stop,
                dispose: stop,
            };
        },
    };
}
import { errorCode as joltErrorCode } from '../core/error-code.js'
//# sourceMappingURL=replay.js.map