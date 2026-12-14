import { registerPlayback, validateProgress, createClock } from '../core/playback.js';
export function effectTarget(target, host) {
    const view = host.document.defaultView;
    if (!(target instanceof view.HTMLElement) ||
        target.ownerDocument !== host.document ||
        !target.isConnected)
        throw new TypeError(process.env.NODE_ENV !== 'production' ? 'Effects require a mounted HTMLElement in their runtime document.' : joltErrorCode("JDMJCNO"));
    return view;
}
export function effectOptions(value, allowed) {
    if (!value ||
        typeof value !== 'object' ||
        Array.isArray(value) ||
        Object.keys(value).some((k) => !allowed.includes(k)))
        throw new TypeError(process.env.NODE_ENV !== 'production' ? 'Unknown effect option.' : joltErrorCode("J3R9D5F"));
}
export function finiteOption(value, name, min = 0, inclusive = true) {
    if (typeof value !== 'number' ||
        !Number.isFinite(value) ||
        (inclusive ? value < min : value <= min))
        throw new RangeError(process.env.NODE_ENV !== 'production' ? `${name} must be finite and ${inclusive ? 'at least' : 'greater than'} ${min}.` : joltErrorCode("JQGX6XF"));
    return value;
}
/** Restore only styles still owned by the effect; external writes always survive. */
export class EffectStyles {
    target;
    held = new Map();
    constructor(target) {
        this.target = target;
    }
    set(name, value) {
        const style = this.target.style;
        let entry = this.held.get(name);
        if (!entry) {
            entry = {
                before: style.getPropertyValue(name),
                priority: style.getPropertyPriority(name),
                written: '',
            };
            this.held.set(name, entry);
        }
        else if (style.getPropertyValue(name) !== entry.written ||
            style.getPropertyPriority(name)) {
            throw new Error(process.env.NODE_ENV !== 'production' ? `Application changed the effect-owned ${name}.` : joltErrorCode("J3P4STD"));
        }
        style.setProperty(name, value);
        entry.written = style.getPropertyValue(name);
    }
    owns() {
        return [...this.held].every(([name, entry]) => this.target.style.getPropertyValue(name) === entry.written &&
            !this.target.style.getPropertyPriority(name));
    }
    restore() {
        const style = this.target.style;
        for (const [name, entry] of this.held) {
            if (style.getPropertyValue(name) !== entry.written ||
                style.getPropertyPriority(name))
                continue;
            if (entry.before)
                style.setProperty(name, entry.before, entry.priority);
            else
                style.removeProperty(name);
        }
        this.held.clear();
    }
}
const owners = new WeakMap();
/** One rendering owner per kind, including across otherwise independent runtimes. */
export function effectOwnership(target, kind, host, dispose) {
    const slots = owners.get(target) ?? new Map();
    const previous = slots.get(kind);
    if (previous && previous.host.identity !== host.identity)
        throw new Error(process.env.NODE_ENV !== 'production' ? 'Effect target belongs to another motion context.' : joltErrorCode("J9UU3QW"));
    previous?.dispose();
    const entry = { host, dispose };
    slots.set(kind, entry);
    owners.set(target, slots);
    return () => {
        if (slots.get(kind) === entry)
            slots.delete(kind);
        if (!slots.size)
            owners.delete(target);
    };
}
/** WAAPI plays finite visual layers. A painter opts into the existing context clock. */
export class EffectAnimation {
    host;
    duration;
    render;
    settle;
    terminalTime;
    ready = Promise.resolve();
    finished;
    resolve;
    clock;
    effects = [];
    ended = false;
    held = false;
    completed = false;
    notify;
    unlisten = [];
    cancelTimer;
    task = {
        write: () => this.paint(),
        update: () => !this.ended && !this.held,
    };
    constructor(host, duration, frames, render, settle, terminalTime = duration) {
        this.host = host;
        this.duration = duration;
        this.render = render;
        this.settle = settle;
        this.terminalTime = terminalTime;
        if (duration !== Infinity)
            finiteOption(duration, 'Effect duration');
        finiteOption(terminalTime, 'Effect terminal time');
        this.finished = new Promise((resolve) => {
            this.resolve = resolve;
        });
        this.clock = createClock(() => host.scheduler.now());
        this.notify = registerPlayback(this, () => ({
            time: this.time(),
            duration,
            paused: this.held,
            ready: true,
            settled: this.ended,
            completed: this.completed,
        }));
        try {
            for (const item of frames) {
                const effect = item.target.animate(item.frames, {
                    duration,
                    fill: 'both',
                    easing: 'linear',
                });
                effect.pause();
                effect.currentTime = 0;
                this.effects.push(effect);
            }
            this.unlisten.push(host.visibility(() => this.sync()));
            this.unlisten.push(host.onReduced(() => {
                if (host.reduced())
                    this.finish(true);
            }));
            host.remember(this);
            this.paint();
            this.sync();
            // Let the caller install its owner before an immediate completion releases it.
            queueMicrotask(() => {
                if (!this.ended && (!duration || host.reduced()))
                    this.finish(true);
            });
        }
        catch (error) {
            this.finish(false);
            throw error;
        }
    }
    get paused() {
        return this.held;
    }
    get disposed() {
        return this.ended;
    }
    time() {
        return Math.min(this.duration, Math.max(0, this.clock.time()));
    }
    get progress() {
        if (!Number.isFinite(this.duration))
            throw new RangeError(process.env.NODE_ENV !== 'production' ? 'Progress requires a finite animation.' : joltErrorCode("JX519IW"));
        return this.duration ? this.time() / this.duration : 1;
    }
    set progress(value) {
        validateProgress(value, this.duration);
        if (this.ended)
            return;
        this.clock.seek(value * this.duration);
        this.paint();
        this.sync();
        this.notify();
        if (value === 1)
            this.finish(true);
    }
    pause() {
        if (this.ended || this.held)
            return;
        this.clock.pause();
        this.held = true;
        this.paint();
        this.sync();
        this.notify();
    }
    play() {
        if (this.ended || !this.held)
            return;
        this.held = false;
        this.clock.play();
        this.sync();
        this.notify();
    }
    paint() {
        if (this.ended)
            return;
        try {
            this.render?.(this.time());
        }
        catch (error) {
            this.finish(false);
            throw error;
        }
    }
    sync() {
        this.cancelTimer?.();
        this.cancelTimer = undefined;
        this.host.scheduler.remove(this.task);
        if (this.ended)
            return;
        for (const effect of this.effects) {
            effect.pause();
            effect.currentTime = this.time();
            if (!this.held && !this.host.document.hidden)
                effect.play();
        }
        if (!this.held) {
            if (this.render)
                this.host.scheduler.add(this.task);
            if (Number.isFinite(this.duration))
                this.cancelTimer = this.host.after(Math.max(0, this.duration - this.time()), () => this.finish(true));
        }
    }
    finish(completed) {
        if (this.ended)
            return;
        const time = completed ? this.terminalTime : this.time();
        this.clock.seek(time);
        this.clock.cancel();
        this.ended = true;
        this.completed = completed;
        this.cancelTimer?.();
        this.host.scheduler.remove(this.task);
        for (const unlisten of this.unlisten)
            unlisten();
        for (const effect of this.effects)
            effect.cancel();
        this.effects = [];
        try {
            this.settle(completed, time);
        }
        finally {
            this.resolve(completed);
            this.notify();
        }
    }
    stop() {
        this.finish(false);
    }
    cancel() {
        this.stop();
    }
    dispose() {
        this.stop();
    }
    then(fulfilled, rejected) {
        return this.finished.then(fulfilled, rejected);
    }
}
/** Overlay children never participate in layout, hit testing, or the accessibility tree. */
export function decorativeLayer(target, name) {
    const element = target.ownerDocument.createElement('span');
    element.dataset.joltEffect = name;
    element.setAttribute('aria-hidden', 'true');
    element.setAttribute('inert', '');
    element.style.cssText =
        'position:absolute;inset:0;pointer-events:none;user-select:none;border-radius:inherit;overflow:hidden;';
    return element;
}
const positions = new WeakMap();
export function positioned(target) {
    let entry = positions.get(target);
    if (!entry) {
        entry = { count: 0, styles: new EffectStyles(target) };
        if (target.ownerDocument.defaultView.getComputedStyle(target).position === 'static')
            entry.styles.set('position', 'relative');
        positions.set(target, entry);
    }
    entry.count++;
    let released = false;
    return () => {
        if (released)
            return;
        released = true;
        if (!--entry.count) {
            entry.styles.restore();
            positions.delete(target);
        }
    };
}
import { errorCode as joltErrorCode } from '../core/error-code.js'
//# sourceMappingURL=effect.js.map