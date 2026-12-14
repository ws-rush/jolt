import { numericMap } from '../core/numeric-map.js';
import { colorMixer } from '../core/color.js';
import { scalarSample, } from '../core/scalar.js';
import { colorCSS } from './properties.js';
export function finite(value, name = 'value') {
    if (typeof value !== 'number' || !Number.isFinite(value))
        throw new TypeError(process.env.NODE_ENV !== 'production' ? `${name} must be finite.` : joltErrorCode("JVGNT38"));
    return value;
}
/** Internal node, never returned directly from the public facade. */
export class NumericValue {
    scheduler;
    report;
    forget;
    kind = 'number';
    position;
    speed = 0;
    time;
    ended = false;
    listeners = new Set();
    endings = new Set();
    observers = new Set();
    notified;
    writer;
    notify = {
        write: () => {
            const value = this.get();
            if (value === this.notified)
                return;
            this.notified = value;
            for (const listener of [...this.observers]) {
                if (this.ended || !this.observers.has(listener))
                    continue;
                try {
                    listener(value);
                }
                catch (error) {
                    this.report(error);
                }
            }
        },
    };
    constructor(scheduler, initial, report, forget) {
        this.scheduler = scheduler;
        this.report = report;
        this.forget = forget;
        this.position = this.notified = finite(initial);
        this.time = scheduler.now();
    }
    get disposed() {
        return this.ended;
    }
    get moving() {
        return false;
    }
    get depth() {
        return 0;
    }
    activity(cache = new Map()) {
        if (!cache.has(this))
            cache.set(this, this.moving);
        return cache.get(this);
    }
    get demanded() {
        return !!(this.listeners.size || this.observers.size);
    }
    demandChanged() { }
    get() {
        return this.position;
    }
    getVelocity() {
        return this.ended ? 0 : this.speed;
    }
    sample(cache = new Map()) {
        let sample = cache.get(this);
        if (!sample) {
            sample = { value: this.get(), velocity: this.getVelocity() };
            cache.set(this, sample);
        }
        return sample;
    }
    assert() {
        if (this.ended)
            throw new Error(process.env.NODE_ENV !== 'production' ? 'The motion value is disposed.' : joltErrorCode("J9MJ67M"));
    }
    set(value) {
        this.assert();
        finite(value);
        this.writer?.();
        const at = this.scheduler.now();
        const elapsed = at - this.time;
        const velocity = elapsed > 0 ? ((value - this.position) * 1000) / elapsed : this.speed;
        this.time = at;
        this.publish(value, velocity);
    }
    claimWriter(cancel) {
        this.assert();
        this.writer?.();
        this.writer = cancel;
    }
    releaseWriter(cancel) {
        if (this.writer === cancel)
            this.writer = undefined;
    }
    writeSample(value, velocity) {
        this.assert();
        this.time = this.scheduler.now();
        this.publish(value, velocity);
    }
    publish(value, velocity) {
        finite(value);
        finite(velocity, 'velocity');
        const changed = value !== this.position || velocity !== this.speed;
        this.position = value;
        this.speed = velocity;
        if (!changed)
            return;
        this.changed();
    }
    /** Public samples can change on lifecycle boundaries without losing retained momentum. */
    changed() {
        for (const listener of [...this.listeners])
            if (!this.ended && this.listeners.has(listener))
                listener();
        if (this.observers.size)
            this.scheduler.add(this.notify);
    }
    listen(change, ending = () => { }) {
        this.assert();
        this.listeners.add(change);
        this.endings.add(ending);
        this.demandChanged();
        return () => {
            this.listeners.delete(change);
            this.endings.delete(ending);
            this.demandChanged();
        };
    }
    onDispose(ending) {
        this.assert();
        this.endings.add(ending);
        return () => {
            this.endings.delete(ending);
        };
    }
    subscribe(listener) {
        this.assert();
        if (typeof listener !== 'function')
            throw new TypeError(process.env.NODE_ENV !== 'production' ? 'Expected a value listener.' : joltErrorCode("JJ7T6MX"));
        this.observers.add(listener);
        this.demandChanged();
        return () => {
            this.observers.delete(listener);
            if (!this.observers.size)
                this.scheduler.remove(this.notify);
            this.demandChanged();
        };
    }
    dispose() {
        if (this.ended)
            return;
        this.writer?.();
        this.writer = undefined;
        this.ended = true;
        this.speed = 0;
        this.scheduler.remove(this.notify);
        for (const ending of [...this.endings])
            ending();
        this.listeners.clear();
        this.endings.clear();
        this.observers.clear();
        this.forget();
    }
    readableHandle() {
        const node = this;
        return {
            get: () => node.get(),
            getVelocity: () => node.getVelocity(),
            subscribe: (listener) => node.subscribe(listener),
            get disposed() {
                return node.disposed;
            },
            dispose: () => node.dispose(),
        };
    }
    handle() {
        return Object.assign(this.readableHandle(), {
            set: (value) => this.set(value),
        });
    }
}
/** Multi-input reads stay lazy. All consumers see the final source samples in the write phase. */
export class ArithmeticValueNode extends NumericValue {
    left;
    op;
    right;
    maximum;
    sources;
    unlisten = [];
    sourceEndings = [];
    level;
    constructor(left, op, right, maximum, report, forget) {
        const sources = [
            ...new Set([left, ...(right instanceof NumericValue ? [right] : [])]),
        ];
        if (sources.some((source) => source.disposed ||
            source.kind !== 'number' ||
            source.depth >= 32 ||
            source.scheduler !== left.scheduler))
            throw new TypeError(process.env.NODE_ENV !== 'production' ? 'Scalar operations need live numeric values from the same runtime within 32 levels.' : joltErrorCode("JK1093A"));
        if (typeof right === 'number')
            finite(right);
        const cache = new Map();
        const a = left.sample(cache), b = right instanceof NumericValue
            ? right.sample(cache)
            : { value: right ?? 0, velocity: 0 };
        super(left.scheduler, scalarSample(op, a.value, a.velocity, b.value, b.velocity, maximum).value, report, forget);
        this.left = left;
        this.op = op;
        this.right = right;
        this.maximum = maximum;
        this.sources = sources;
        this.level = Math.max(...sources.map((source) => source.depth)) + 1;
        this.sourceEndings = sources.map((source) => source.onDispose(() => this.dispose()));
    }
    get depth() {
        return this.level;
    }
    get moving() {
        return this.activity();
    }
    activity(cache = new Map()) {
        if (!cache.has(this))
            cache.set(this, !this.ended && this.sources.some((source) => source.activity(cache)));
        return cache.get(this);
    }
    sample(cache = new Map()) {
        const cached = cache.get(this);
        if (cached)
            return cached;
        if (this.ended)
            return { value: this.position, velocity: 0 };
        const a = this.left.sample(cache);
        const b = this.right instanceof NumericValue
            ? this.right.sample(cache)
            : { value: this.right ?? 0, velocity: 0 };
        const result = scalarSample(this.op, a.value, a.velocity, b.value, b.velocity, this.maximum);
        cache.set(this, result);
        return result;
    }
    get() {
        return this.ended ? this.position : this.sample().value;
    }
    getVelocity() {
        return this.ended ? 0 : this.sample().velocity;
    }
    demandChanged() {
        if (this.ended)
            return;
        if (this.demanded && !this.unlisten.length)
            this.unlisten = this.sources.map((source) => source.listen(() => {
                const sample = this.sample();
                this.publish(sample.value, sample.velocity);
            }));
        else if (!this.demanded) {
            for (const stop of this.unlisten)
                stop();
            this.unlisten = [];
        }
    }
    dispose() {
        if (this.ended)
            return;
        this.position = this.get();
        for (const stop of this.unlisten)
            stop();
        for (const stop of this.sourceEndings)
            stop();
        this.unlisten = this.sourceEndings = [];
        super.dispose();
        this.sources = [];
        this.left = undefined;
        this.right = undefined;
    }
}
/** Mutable input with an optional analytical playback reader; frame work follows demand. */
export class MotionInputNode extends NumericValue {
    reader;
    wake;
    get observed() {
        return this.demanded;
    }
    playback(reader, wake) {
        this.reader = reader;
        this.wake = wake;
    }
    get() {
        return this.reader?.().value ?? super.get();
    }
    getVelocity() {
        return this.ended ? 0 : (this.reader?.().velocity ?? super.getVelocity());
    }
    get moving() {
        return !this.ended && (this.reader?.().moving ?? false);
    }
    demandChanged() {
        this.wake?.();
    }
}
/** A numeric driver mapped through the same premultiplied OKLab mixer as native. */
export class ColorMappedNode extends NumericValue {
    source;
    kind = 'color';
    unsubscribe;
    stopEnding;
    map;
    mixes;
    constructor(source, input, colors, options, report, forget) {
        if (source.disposed || source.kind !== 'number' || source.depth >= 32)
            throw new TypeError(process.env.NODE_ENV !== 'production' ? 'Color mappings require a live numeric source within the graph depth budget.' : joltErrorCode("JIWH1FN"));
        const map = numericMap(input, colors.map((_, i) => i), options);
        const mixes = colors.slice(1).map((color, i) => colorMixer(colors[i], color));
        const at = Math.max(0, Math.min(colors.length - 1, map.sample(source.get()).value));
        const index = Math.min(mixes.length - 1, Math.floor(at));
        super(source.scheduler, mixes[index](at - index), report, forget);
        this.source = source;
        this.map = map;
        this.mixes = mixes;
        this.stopEnding = source.onDispose(() => this.dispose());
    }
    get depth() {
        return this.source.depth + 1;
    }
    get moving() {
        return this.activity();
    }
    activity(cache = new Map()) {
        if (!cache.has(this))
            cache.set(this, !this.ended && this.source.activity(cache));
        return cache.get(this);
    }
    get() {
        if (this.ended)
            return this.position;
        const at = Math.max(0, Math.min(this.mixes.length, this.map.sample(this.source.get()).value));
        const index = Math.min(this.mixes.length - 1, Math.floor(at));
        return this.mixes[index](at - index);
    }
    getVelocity() {
        return 0;
    }
    demandChanged() {
        if (this.ended)
            return;
        if (this.demanded && !this.unsubscribe)
            this.unsubscribe = this.source.listen(() => this.publish(this.get(), 0));
        else if (!this.demanded) {
            this.unsubscribe?.();
            this.unsubscribe = undefined;
        }
    }
    colorHandle() {
        const node = this;
        return {
            type: 'color',
            get: () => colorCSS(node.get()),
            getVelocity: () => 0,
            subscribe: (listener) => node.subscribe((value) => listener(colorCSS(value))),
            get disposed() {
                return node.disposed;
            },
            dispose: () => node.dispose(),
        };
    }
    dispose() {
        if (this.ended)
            return;
        this.position = this.get();
        this.unsubscribe?.();
        this.stopEnding();
        super.dispose();
        this.source = undefined;
    }
}
/** Lazy reads, with dependency notifications only while a consumer needs updates. */
export class DerivedValueNode extends NumericValue {
    source;
    map;
    unsubscribe;
    stopEnding;
    level;
    constructor(source, map, report, forget) {
        if (source.disposed || source.depth >= 32)
            throw new RangeError(process.env.NODE_ENV !== 'production' ? 'A value graph needs a live source and at most 32 derived/follower levels.' : joltErrorCode("JN4PF35"));
        super(source.scheduler, map.sample(source.get()).value, report, forget);
        this.source = source;
        this.map = map;
        this.level = source.depth + 1;
        this.stopEnding = source.onDispose(() => this.dispose());
    }
    get depth() {
        return this.level;
    }
    get mapping() {
        return { source: this.source, map: this.map };
    }
    remap(map) {
        if (this.ended)
            return;
        this.map = map;
        this.publish(this.get(), this.getVelocity());
    }
    get moving() {
        return this.activity();
    }
    activity(cache = new Map()) {
        if (!cache.has(this))
            cache.set(this, !this.ended && this.source.activity(cache));
        return cache.get(this);
    }
    sample(cache = new Map()) {
        const cached = cache.get(this);
        if (cached)
            return cached;
        if (this.ended)
            return { value: this.position, velocity: 0 };
        const source = this.source.sample(cache), mapped = this.map.sample(source.value);
        const result = {
            value: mapped.value,
            velocity: finite(mapped.slope * source.velocity, 'mapped velocity'),
        };
        cache.set(this, result);
        return result;
    }
    get() {
        return this.sample().value;
    }
    getVelocity() {
        return this.sample().velocity;
    }
    demandChanged() {
        if (this.ended)
            return;
        if (this.demanded && !this.unsubscribe)
            this.unsubscribe = this.source.listen(() => this.publish(this.get(), this.getVelocity()));
        else if (!this.demanded) {
            this.unsubscribe?.();
            this.unsubscribe = undefined;
        }
    }
    dispose() {
        if (this.ended)
            return;
        this.position = this.get();
        this.unsubscribe?.();
        this.stopEnding();
        super.dispose();
        this.source = undefined;
    }
}
import { errorCode as joltErrorCode } from '../core/error-code.js'
//# sourceMappingURL=value.js.map