/** Isolated test clock. Optional native tracks are held and sought at the exact logical time. */
export class ReplayClock {
    native;
    reduced;
    time = 0;
    tracks = new Set();
    timers = new Set();
    frames = new Set();
    constructor(native, reduced = false) {
        this.native = native;
        this.reduced = reduced;
        if (native && !native.control)
            throw new Error(process.env.NODE_ENV !== 'production' ? 'Native replay requires a seekable driver.' : joltErrorCode("JRSFCDO"));
    }
    now = () => this.time;
    get resources() {
        return this.tracks.size + this.timers.size + this.frames.size;
    }
    frame(callback) {
        this.frames.add(callback);
        return () => {
            this.frames.delete(callback);
        };
    }
    after(ms, callback) {
        const timer = { at: this.time + ms, callback };
        this.timers.add(timer);
        return () => {
            this.timers.delete(timer);
        };
    }
    play(view, track, started, end) {
        const playback = {
            view,
            track,
            started,
            offset: 0,
            held: false,
            end,
            done: false,
        };
        if (this.native) {
            playback.handle = this.native.play(view, track, this.native.now(), () => { });
            this.native.control(view, playback.handle, 0, true, 'pause');
        }
        this.tracks.add(playback);
        return playback;
    }
    elapsed(handle) {
        const p = handle;
        return p.offset + (p.held ? 0 : this.time - p.started);
    }
    control(_view, handle, elapsed, paused) {
        const p = handle;
        p.offset = elapsed;
        p.started = this.time;
        p.held = paused;
        this.native?.control(p.view, p.handle, elapsed, true, 'seek');
    }
    stop(_view, handle) {
        this.finish(handle, false);
    }
    finish(p, completed) {
        if (p.done)
            return;
        p.done = true;
        this.tracks.delete(p);
        if (this.native)
            this.native.stop(p.view, p.handle);
        p.end(completed);
    }
    presented(view, property) {
        return this.native?.presented(view, property);
    }
    sync(view, excluding) {
        this.native?.sync?.(view, excluding);
    }
    reducedMotion() {
        return this.reduced;
    }
    advanceTo(at) {
        if (!Number.isFinite(at) || at < this.time)
            throw new RangeError(process.env.NODE_ENV !== 'production' ? 'Replay time must be finite and monotonic.' : joltErrorCode("J4DRII9"));
        this.time = at;
        // No interpolation of missing frames: callbacks see the original elapsed gap.
        for (const p of [...this.tracks]) {
            this.native?.control(p.view, p.handle, this.elapsed(p), true, 'seek');
            if (!p.held && this.elapsed(p) >= p.track.end)
                this.finish(p, true);
        }
        for (const timer of [...this.timers]) {
            if (timer.at <= at && this.timers.delete(timer))
                timer.callback();
        }
        const frames = [...this.frames];
        this.frames.clear();
        for (const callback of frames)
            callback();
    }
    dispose() {
        let error;
        for (const p of [...this.tracks]) {
            try {
                this.finish(p, false);
            }
            catch (failure) {
                error ??= failure;
            }
        }
        this.timers.clear();
        this.frames.clear();
        if (error)
            throw error;
    }
}
import { errorCode as joltErrorCode } from '../core/error-code.js'
//# sourceMappingURL=clock.js.map