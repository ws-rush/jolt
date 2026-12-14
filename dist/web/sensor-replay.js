import { validateSensorSamples, } from '../core/sensor-replay.js';
import { sensorReplayDriver } from './sensor-replay-bridge.js';
/** Explicit synthetic input. It never grants permission or proves hardware availability. */
export function replaySensor(source, input, options = {}) {
    const samples = validateSensorSamples(source.kind, input);
    if (options.manual !== undefined && typeof options.manual !== 'boolean')
        throw new TypeError(process.env.NODE_ENV !== 'production' ? 'manual must be boolean.' : joltErrorCode("JN0PXW1"));
    const begin = sensorReplayDriver(source);
    let driver, timer;
    let elapsed = 0, started = 0, index = 0, allowed = false, held = false, running = false, ended = false;
    const duration = samples.at(-1).time;
    let resolve;
    const finished = new Promise((done) => {
        resolve = done;
    });
    const time = () => Math.min(duration, elapsed + (running ? driver.now() - started : 0));
    const freeze = () => {
        if (running)
            elapsed = time();
        running = false;
        timer?.();
        timer = undefined;
    };
    const finish = (completed) => {
        if (ended)
            return;
        freeze();
        ended = true;
        const current = driver;
        driver = undefined;
        samples.length = 0;
        try {
            current?.end();
        }
        finally {
            resolve(completed);
        }
    };
    const apply = (at) => {
        elapsed = at;
        while (!ended &&
            allowed &&
            !held &&
            index < samples.length &&
            samples[index].time <= at)
            driver.inject(samples[index++]);
        if (!ended && index === samples.length)
            finish(true);
    };
    const schedule = () => {
        if (!driver || ended)
            return;
        freeze();
        if (!allowed || held || options.manual)
            return;
        started = driver.now();
        running = true;
        timer = driver.after(Math.max(0, samples[index].time - elapsed), () => {
            const at = time();
            freeze();
            apply(at);
            if (!ended)
                schedule();
        });
    };
    driver = begin({
        allowed(active) {
            if (allowed === active)
                return;
            // Capture the old running clock before changing permission/demand state.
            if (driver)
                freeze();
            allowed = active;
            if (driver)
                schedule();
        },
        dispose: () => finish(false),
    });
    if (ended) {
        driver.end();
        driver = undefined;
    }
    else
        schedule();
    return {
        finished,
        get paused() {
            return held || !allowed;
        },
        get disposed() {
            return ended;
        },
        get time() {
            return time();
        },
        duration,
        advanceTo(at) {
            if (!options.manual)
                throw new Error(process.env.NODE_ENV !== 'production' ? 'advanceTo requires manual replay.' : joltErrorCode("J11AFK9"));
            if (ended)
                throw new Error(process.env.NODE_ENV !== 'production' ? 'Replay has finished.' : joltErrorCode("JORFWGE"));
            if (!Number.isFinite(at) || at < elapsed || at > duration)
                throw new RangeError(process.env.NODE_ENV !== 'production' ? 'Replay time must increase within its duration.' : joltErrorCode("JDGSMQZ"));
            if (held || !allowed)
                throw new Error(process.env.NODE_ENV !== 'production' ? 'Replay is paused or has no active sensor consumers.' : joltErrorCode("J9PMGFL"));
            apply(at);
        },
        pause() {
            if (!ended) {
                freeze();
                held = true;
            }
        },
        play() {
            if (!ended) {
                held = false;
                schedule();
            }
        },
        stop: () => finish(false),
        dispose: () => finish(false),
    };
}
import { errorCode as joltErrorCode } from '../core/error-code.js'
//# sourceMappingURL=sensor-replay.js.map