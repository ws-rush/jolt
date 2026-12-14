/** Stores numeric IDs only. Never keeps DOM, values or completed owners in history. */
export class DiagnosticCollector {
    read;
    forget;
    ids = new WeakMap();
    nextId = 0;
    sequence = 0;
    events = [];
    final;
    ended = false;
    capacity;
    constructor(options, read, forget) {
        this.read = read;
        this.forget = forget;
        if (options?.development !== true)
            throw new TypeError(process.env.NODE_ENV !== 'production' ? 'Web diagnostics require development: true.' : joltErrorCode("JOEIF6D"));
        this.capacity = options.maxEvents ?? 200;
        if (!Number.isInteger(this.capacity) || this.capacity < 1 || this.capacity > 2000)
            throw new RangeError(process.env.NODE_ENV !== 'production' ? 'maxEvents must be an integer from 1 to 2000.' : joltErrorCode("J8PCW6J"));
    }
    id(value) {
        let id = this.ids.get(value);
        if (id === undefined) {
            id = ++this.nextId;
            this.ids.set(value, id);
        }
        return id;
    }
    record(event) {
        if (this.ended)
            return;
        this.events.push({ sequence: ++this.sequence, ...event });
        if (this.events.length > this.capacity)
            this.events.splice(0, this.events.length - this.capacity);
    }
    snapshot() {
        const data = this.read?.() ??
            this.final ?? { disposed: true, resources: {}, targets: [] };
        return {
            ...data,
            resources: { ...data.resources },
            targets: data.targets.map((target) => ({
                ...target,
                channels: target.channels.map((channel) => ({ ...channel })),
            })),
            events: this.events.map((event) => ({ ...event })),
        };
    }
    end() {
        if (this.ended)
            return;
        this.final = this.read?.();
        this.read = undefined;
        this.ended = true;
        const forget = this.forget;
        this.forget = undefined;
        forget?.();
    }
    handle() {
        return {
            identify: (value) => this.id(value),
            snapshot: () => this.snapshot(),
            clear: () => {
                this.events = [];
            },
            dispose: () => {
                this.end();
                this.events = [];
            },
        };
    }
}
import { errorCode as joltErrorCode } from '../core/error-code.js'
//# sourceMappingURL=diagnostics.js.map