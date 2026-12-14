import { playbackSource } from '../core/playback.js';
import { NumericValue } from './value.js';
/** A demand-driven observer of an existing clock, never an independent animation. */
export class ProgressNode extends NumericValue {
    source;
    off;
    task = {
        update: () => {
            this.refresh();
            return this.demanded && this.moving;
        },
    };
    constructor(animation, scheduler, report, forget) {
        const source = playbackSource(animation), state = source.read();
        if (!Number.isFinite(state.duration))
            throw new RangeError(process.env.NODE_ENV !== 'production' ? 'Progress requires a known finite animation duration.' : joltErrorCode("JZCPQL9"));
        super(scheduler, position(state), report, forget);
        this.source = source;
        this.off = source.subscribe(() => {
            this.refresh();
            this.demandChanged();
        });
        if (state.settled)
            this.off();
    }
    get() {
        return this.ended ? this.position : position(this.source.read());
    }
    getVelocity() {
        const s = this.source.read();
        return !this.ended && this.moving && s.duration > 0 ? 1000 / s.duration : 0;
    }
    get moving() {
        if (this.ended)
            return false;
        const s = this.source.read();
        return s.ready && !s.settled && !s.paused && s.duration > 0;
    }
    refresh() {
        if (this.ended)
            return;
        this.publish(this.get(), this.getVelocity());
        if (this.source.read().settled)
            this.off();
    }
    demandChanged() {
        if (!this.ended && this.demanded && this.moving)
            this.scheduler.add(this.task);
        else
            this.scheduler.remove(this.task);
    }
    dispose() {
        if (this.ended)
            return;
        this.position = this.get();
        this.off();
        this.scheduler.remove(this.task);
        super.dispose();
    }
}
function position(state) {
    return (state.position ??
        (state.completed
            ? 1
            : state.duration > 0
                ? Math.max(0, Math.min(1, state.time / state.duration))
                : 0));
}
import { errorCode as joltErrorCode } from '../core/error-code.js'
//# sourceMappingURL=progress.js.map