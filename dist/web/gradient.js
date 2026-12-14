import { cloneFrame, put, take, projectGradient, } from '../core/gradient.js';
import { createTrack } from '../core/track.js';
import { resolveTransition } from '../core/transition.js';
import { EffectAnimation, EffectStyles, effectOptions, effectOwnership, effectTarget, } from './effect.js';
import { valuePlan, valueTrack } from './value-playback.js';
import { colorCSS } from './properties.js';
import { linearGradientCSS } from './gradient-css.js';
import { parseColor } from './style.js';
function patch(input, count, host, live) {
    const initializing = count === 0;
    effectOptions(input, ['colors', 'stops', 'angle', 'center', 'radius']);
    const result = new Map();
    const add = (key, value, color = false) => {
        if (value === undefined)
            return;
        if (value && typeof value === 'object') {
            if (!live)
                throw new TypeError(process.env.NODE_ENV !== 'production' ? 'Use bind() for gradient motion values.' : joltErrorCode("JK2UTA9"));
            result.set(key, host.value(value, color));
            return;
        }
        if (color) {
            if (typeof value !== 'string')
                throw new TypeError(process.env.NODE_ENV !== 'production' ? 'Gradient colors must be CSS colors.' : joltErrorCode("JHFDLE4"));
            result.set(key, parseColor(host.document, value));
            return;
        }
        if (typeof value !== 'number' || !Number.isFinite(value))
            throw new RangeError(process.env.NODE_ENV !== 'production' ? 'Gradient components must be finite.' : joltErrorCode("J0I5G3U"));
        if (key === 'radius' && value < 0)
            throw new RangeError(process.env.NODE_ENV !== 'production' ? 'Gradient radius must be nonnegative.' : joltErrorCode("JIYAPQV"));
        if (key.startsWith('stop:') && (value < 0 || value > 1))
            throw new RangeError(process.env.NODE_ENV !== 'production' ? 'Gradient stops must be between zero and one.' : joltErrorCode("J5R4KLD"));
        result.set(key, value);
    };
    if (input.colors !== undefined) {
        if (!Array.isArray(input.colors) ||
            input.colors.length < 2 ||
            input.colors.length > 8 ||
            (count && input.colors.length !== count))
            throw new RangeError(process.env.NODE_ENV !== 'production' ? 'A gradient requires two to eight colors and keeps its color count.' : joltErrorCode("JTTUXWL"));
        count = input.colors.length;
        Array.from(input.colors).forEach((value, i) => {
            if (value === undefined)
                throw new TypeError(process.env.NODE_ENV !== 'production' ? 'Gradient colors cannot be empty.' : joltErrorCode("J35H5IS"));
            add(`color:${i}`, value, true);
        });
    }
    if (input.stops !== undefined) {
        if (!Array.isArray(input.stops) || input.stops.length !== count)
            throw new RangeError(process.env.NODE_ENV !== 'production' ? 'Provide one gradient stop per color.' : joltErrorCode("J6JAUDG"));
        Array.from(input.stops).forEach((value, i) => {
            if (value === undefined)
                throw new TypeError(process.env.NODE_ENV !== 'production' ? 'Gradient stops cannot be empty.' : joltErrorCode("JW8WWWH"));
            add(`stop:${i}`, value);
        });
        if (input.stops.every((v) => typeof v === 'number') &&
            input.stops.some((v, i) => i > 0 && v < input.stops[i - 1]))
            throw new RangeError(process.env.NODE_ENV !== 'production' ? 'Gradient stops must be ordered.' : joltErrorCode("JUTBWW7"));
    }
    else if (initializing && input.colors !== undefined)
        input.colors.forEach((_, i) => result.set(`stop:${i}`, i / (count - 1)));
    add('angle', input.angle);
    if (input.center !== undefined)
        effectOptions(input.center, ['x', 'y']);
    add('x', input.center?.x);
    add('y', input.center?.y);
    add('radius', input.radius);
    return result;
}
export function createGradient(target, options, host) {
    effectTarget(target, host);
    effectOptions(options, ['type', 'colors', 'stops', 'angle', 'center', 'radius']);
    if (!['linear', 'radial', 'conic'].includes(options.type))
        throw new TypeError(process.env.NODE_ENV !== 'production' ? 'Unknown gradient type.' : joltErrorCode("JN60YFD"));
    if (!options.colors)
        throw new TypeError(process.env.NODE_ENV !== 'production' ? 'Gradient colors are required.' : joltErrorCode("J9YR4DW"));
    const { type, ...values } = options;
    const initial = patch(values, 0, host, true);
    return new Gradient(target, type, initial, host);
}
class Gradient {
    target;
    type;
    host;
    frame = {
        colors: [],
        stops: [],
        angle: 180,
        x: 0.5,
        y: 0.5,
        radius: 0.5,
    };
    bindings = new Map();
    runs = new Set();
    styles;
    ended = false;
    held = false;
    off = [];
    background = '';
    paintTask = {
        write: () => {
            if (!this.ended)
                this.paint();
        },
    };
    constructor(target, type, initial, host) {
        this.target = target;
        this.type = type;
        this.host = host;
        const view = effectTarget(target, host);
        this.styles = new EffectStyles(target);
        try {
            this.off.push(effectOwnership(target, 'gradient', host, () => this.dispose()));
            const css = view.getComputedStyle(target);
            this.background = css.backgroundImage;
            for (const [name, value] of [
                ['background-size', 'auto'],
                ['background-repeat', 'no-repeat'],
                ['background-position', '0% 0%'],
                ['background-origin', 'padding-box'],
            ])
                this.styles.set(name, `${value}, ${css.getPropertyValue(name)}`);
            this.install(initial);
            this.paint();
            const handle = {
                get disposed() {
                    return owner.disposed;
                },
                get paused() {
                    return owner.suspended;
                },
                pause: () => this.suspend(),
                play: () => this.resume(),
                cancel: () => this.stop(),
                dispose: () => this.dispose(),
            };
            const owner = this;
            this.off.push(host.register(target, handle, () => this.refresh()));
            this.off.push(host.onReduced(() => {
                if (host.reduced())
                    for (const run of [...this.runs])
                        run.animation.finish(true);
                this.listen();
            }), host.visibility(() => this.listen()));
            const resize = new view.ResizeObserver(() => this.refresh());
            resize.observe(target);
            this.off.push(() => resize.disconnect());
        }
        catch (error) {
            this.dispose();
            throw error;
        }
    }
    get disposed() {
        return this.ended;
    }
    get suspended() {
        return this.held;
    }
    assert() {
        if (this.ended)
            throw new Error(process.env.NODE_ENV !== 'production' ? 'Gradient is disposed.' : joltErrorCode("JIVBLSC"));
        if (!this.target.isConnected || this.target.ownerDocument !== this.host.document) {
            this.dispose();
            throw new Error(process.env.NODE_ENV !== 'production' ? 'Gradient target is detached.' : joltErrorCode("J2VDFKA"));
        }
        if (!this.styles.owns()) {
            this.dispose();
            throw new Error(process.env.NODE_ENV !== 'production' ? 'Application replaced gradient styles.' : joltErrorCode("JXN76V9"));
        }
    }
    snapshot() {
        const result = cloneFrame(this.frame);
        for (const run of this.runs)
            for (const [key, track] of run.tracks)
                put(result, key, track.valueAt(run.animation.time()));
        if (!this.held && !this.host.document.hidden)
            for (const [key, binding] of this.bindings)
                if (!this.host.reduced() || key.startsWith('color:'))
                    put(result, key, binding.source.get());
        return result;
    }
    paint() {
        if (this.ended)
            return;
        const frame = projectGradient(this.snapshot());
        this.frame = frame;
        const stops = frame.colors
            .map((color, i) => `${colorCSS(color)} ${frame.stops[i] * 100}%`)
            .join(',');
        const center = `${frame.x * 100}% ${frame.y * 100}%`;
        const image = this.type === 'linear'
            ? linearGradientCSS(frame.angle, frame.colors, frame.stops)
            : this.type === 'conic'
                ? `conic-gradient(from ${frame.angle}deg at ${center},${stops})`
                : `radial-gradient(circle ${Math.max(0.001, Math.min(this.target.clientWidth, this.target.clientHeight) * frame.radius)}px at ${center},${stops})`;
        this.styles.set('background-image', this.background === 'none' ? image : `${image},${this.background}`);
    }
    refresh() {
        if (this.ended)
            return;
        if (!this.target.isConnected ||
            this.target.ownerDocument !== this.host.document ||
            !this.styles.owns()) {
            this.dispose();
            return;
        }
        this.paint();
    }
    clear(keys) {
        this.frame = this.snapshot();
        for (const key of keys) {
            this.bindings.get(key)?.off?.();
            this.bindings.delete(key);
            for (const run of [...this.runs]) {
                run.tracks.delete(key);
                if (!run.tracks.size)
                    run.animation.stop();
                else if (run.animation.duration === Infinity &&
                    [...run.tracks.values()].every((track) => track.end <= run.animation.time()))
                    run.animation.finish(true);
            }
        }
    }
    listen() {
        for (const [key, binding] of this.bindings) {
            binding.off?.();
            binding.off = undefined;
            if (!this.held &&
                !this.host.document.hidden &&
                !binding.source.disposed &&
                (!this.host.reduced() || key.startsWith('color:')))
                binding.off = binding.source.listen(() => this.host.scheduler.add(this.paintTask), () => {
                    put(this.frame, key, binding.source.get());
                    binding.off?.();
                    if (this.bindings.get(key) === binding)
                        this.bindings.delete(key);
                    this.host.scheduler.add(this.paintTask);
                });
        }
        this.host.scheduler.add(this.paintTask);
    }
    install(values) {
        this.clear(values.keys());
        const owned = new Map();
        for (const [key, value] of values) {
            put(this.frame, key, typeof value === 'number' ? value : value.get());
            if (typeof value !== 'number') {
                const binding = { source: value };
                this.bindings.set(key, binding);
                owned.set(key, binding);
            }
        }
        this.listen();
        return () => {
            if (this.ended)
                return;
            this.frame = this.snapshot();
            for (const [key, binding] of owned)
                if (this.bindings.get(key) === binding) {
                    binding.off?.();
                    this.bindings.delete(key);
                }
            this.paint();
        };
    }
    bind(values) {
        this.assert();
        const input = patch(values, this.frame.colors.length, this.host, true);
        const off = this.install(input);
        this.paint();
        return off;
    }
    set(values) {
        this.assert();
        const input = patch(values, this.frame.colors.length, this.host, false);
        this.install(input);
        this.paint();
    }
    animate(values, transition = {}) {
        this.assert();
        const input = patch(values, this.frame.colors.length, this.host, false);
        const config = valuePlan(transition);
        if (![config.delay, config.duration].every((value) => value === undefined || Number.isFinite(value)))
            throw new RangeError(process.env.NODE_ENV !== 'production' ? 'Gradient duration and delay must be finite.' : joltErrorCode("JVB88RW"));
        if (config.layer !== undefined)
            throw new TypeError(process.env.NODE_ENV !== 'production' ? 'Gradients own their own channels.' : joltErrorCode("JB56AKG"));
        const current = this.snapshot(), tracks = new Map();
        let duration = 0;
        let terminal = 0;
        for (const [key, value] of input) {
            const from = take(current, key);
            let velocity = 0;
            for (const run of this.runs) {
                const track = run.tracks.get(key);
                if (track)
                    velocity = track.velocityAt(run.animation.time());
            }
            const track = key.startsWith('color:')
                ? createTrack('color', [from, value], resolveTransition(config, 'color', 2), 0, this.host.settings())
                : valueTrack(value, config, from, velocity, this.host.settings());
            const endless = track.end === Infinity && track.repeat === Infinity;
            const terminalTime = endless ? track.delay + track.duration : track.end;
            if (!Number.isFinite(terminalTime))
                throw new RangeError(process.env.NODE_ENV !== 'production' ? 'Gradient duration and delay must be finite.' : joltErrorCode("JVB88RW"));
            terminal = Math.max(terminal, terminalTime);
            tracks.set(key, track);
            duration = Math.max(duration, track.end);
        }
        this.clear(input.keys());
        let run;
        const animation = new EffectAnimation(this.host, duration, [], () => this.paint(), (completed, time) => {
            if (run) {
                for (const [key, track] of run.tracks)
                    put(this.frame, key, completed ? track.to : track.valueAt(time));
                this.runs.delete(run);
            }
            if (!this.ended)
                this.paint();
        }, terminal);
        run = { animation, tracks };
        this.runs.add(run);
        if (this.held)
            animation.pause();
        return animation;
    }
    stop() {
        if (this.ended)
            return;
        this.frame = this.snapshot();
        for (const run of [...this.runs])
            run.animation.stop();
        for (const binding of this.bindings.values())
            binding.off?.();
        this.bindings.clear();
        this.host.scheduler.remove(this.paintTask);
        this.paint();
    }
    suspend() {
        if (this.ended || this.held)
            return;
        this.frame = this.snapshot();
        this.held = true;
        for (const run of this.runs)
            run.animation.pause();
        this.listen();
        this.host.scheduler.remove(this.paintTask);
    }
    resume() {
        if (this.ended || !this.held)
            return;
        this.held = false;
        for (const run of this.runs)
            run.animation.play();
        this.listen();
    }
    remove() {
        this.dispose();
    }
    dispose() {
        if (this.ended)
            return;
        this.ended = true;
        for (const run of [...this.runs])
            run.animation.stop();
        for (const binding of this.bindings.values())
            binding.off?.();
        this.bindings.clear();
        this.host.scheduler.remove(this.paintTask);
        for (const off of this.off.splice(0).reverse())
            off();
        this.styles.restore();
    }
}
import { errorCode as joltErrorCode } from '../core/error-code.js'
//# sourceMappingURL=gradient.js.map