import { Application, Color, Trace } from '@nativescript/core';
import { getDriver } from './driver/index.js';
// Only sources that need a frame live here. Idle subscriptions retain no global root reference.
const pending = new Set();
let cancelFrame;
let listening = false;
let suspended = false;
function suspend() {
    suspended = true;
    cancelFrame?.();
    cancelFrame = undefined;
}
function resume() {
    suspended = false;
    schedule();
}
function schedule() {
    if (!pending.size) {
        cancelFrame?.();
        cancelFrame = undefined;
        if (listening && !suspended) {
            Application.off(Application.suspendEvent, suspend);
            Application.off(Application.resumeEvent, resume);
            listening = false;
        }
        return;
    }
    if (!listening) {
        Application.on(Application.suspendEvent, suspend);
        Application.on(Application.resumeEvent, resume);
        listening = true;
    }
    if (cancelFrame || suspended)
        return;
    cancelFrame = getDriver().frame(() => {
        cancelFrame = undefined;
        const time = getDriver().now();
        const sources = [...pending];
        pending.clear();
        // Capture every source before calling any listener: reentrant writes belong to the next batch.
        const deliveries = sources.map((source) => source.snapshot(time));
        for (const source of sources)
            if (source.active)
                pending.add(source);
        for (const deliver of deliveries)
            deliver();
        schedule();
    });
}
function deliver(observer, value, time) {
    try {
        observer.listener(observer.color ? new Color(value) : value, time);
    }
    catch (error) {
        // A consumer failure must not interrupt other consumers or strand the shared frame source.
        Trace.write(`Jolt motion value subscriber failed: ${error instanceof Error ? error.stack : String(error)}`, Trace.categories.Error, Trace.messageType.error);
    }
}
/** Root-owned subscriptions; mappings are evaluated only for consumers that opted in. */
export class ValueObservers {
    read;
    isRunning;
    observers = new Set();
    running = false;
    constructor(read, isRunning) {
        this.read = read;
        this.isRunning = isRunning;
    }
    get size() {
        return this.observers.size;
    }
    get active() {
        return (this.isRunning?.() ?? this.running) && this.observers.size > 0;
    }
    subscribe(read, color, listener, options = {}) {
        if (typeof listener !== 'function')
            throw new TypeError(process.env.NODE_ENV !== 'production' ? 'subscribe() needs a listener function.' : joltErrorCode("JE1VEYS"));
        const time = getDriver().now();
        const observer = { read, color, listener, previous: read(this.read(time)) };
        this.observers.add(observer);
        if (options.immediate !== false)
            deliver(observer, observer.previous, time);
        if (this.active)
            this.changed(true);
        return () => {
            this.observers.delete(observer);
            if (!this.observers.size) {
                pending.delete(this);
                schedule();
            }
        };
    }
    changed(running) {
        this.running = running;
        if (this.observers.size) {
            pending.add(this);
            schedule();
        }
    }
    clear() {
        this.observers.clear();
        pending.delete(this);
        this.running = false;
        schedule();
    }
    snapshot(time) {
        const value = this.read(time);
        const deliveries = [...this.observers].flatMap((observer) => {
            const next = observer.read(value);
            if (Object.is(next, observer.previous))
                return [];
            observer.previous = next;
            return [{ observer, next }];
        });
        return () => {
            for (const { observer, next } of deliveries)
                if (this.observers.has(observer))
                    deliver(observer, next, time);
        };
    }
}
import { errorCode as joltErrorCode } from './core/error-code.js'
//# sourceMappingURL=value-observers.js.map