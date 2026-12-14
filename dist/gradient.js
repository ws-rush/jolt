import { Application, Trace, isAndroid, isIOS } from '@nativescript/core';
import { toView } from './animate.js';
import { colorMixer, parseColor } from './color.js';
import { reducedMotion } from './config.js';
import { getDriver } from './driver/index.js';
import { androidGradient } from './driver/android-gradient.js';
import { iosGradient } from './driver/ios-gradient.js';
import { createTrack } from './track.js';
import { resolveTransition, springs, } from './transition.js';
import { createClock } from './playback.js';
import { cloneFrame, gradientPatch, gradientProgram, put, take, } from './gradient-binding.js';
let factory;
/** Test seam, like `setDriver`. */
export function setGradientPainter(next) {
    factory = next;
}
function platformPainter(view, type) {
    if (isIOS)
        return iosGradient(view, type);
    if (isAndroid)
        return androidGradient(view, type);
    return undefined;
}
const types = ['linear', 'radial', 'conic'];
/**
 * Paints a native gradient behind a layout's children and animates it.
 *
 * ```ts
 * const glow = gradient(halo, { type: 'radial', colors: ['#FF0080', '#7928CA00'], radius: 0.8 })
 * glow.animate({ center: { x: 0.8, y: 0.2 }, radius: 1.2 }, { duration: 2000 })
 * ```
 */
export function gradient(target, options) {
    const view = toView(target);
    const { frame, patch } = prepareGradient(options);
    return new GradientController(view, options.type, frame, patch);
}
/** Validate declarative replacements before removing their current native layer. */
export function prepareGradient(options) {
    if (!options || !types.includes(options.type))
        throw new TypeError(process.env.NODE_ENV !== 'production' ? `Gradient type must be 'linear', 'radial' or 'conic'.` : joltErrorCode("JPL4PTG"));
    if (!options.colors)
        throw new RangeError(process.env.NODE_ENV !== 'production' ? 'A gradient needs between two and eight colors.' : joltErrorCode("JYJGXJ7"));
    const base = {
        colors: [],
        stops: [],
        angle: 180,
        x: 0.5,
        y: 0.5,
        radius: 0.5,
    };
    const patch = gradientPatch(options, 0);
    const prepared = gradientProgram({ at: () => base, remaining: 0, elapsed: () => 0 }, patch);
    return { frame: prepared.current, patch };
}
class GradientController {
    view;
    type;
    painter;
    player;
    program;
    model;
    removed = false;
    _suspended = false;
    background = false;
    unloadedView = false;
    running;
    bindings = new Map();
    releases = [];
    cancelWindow;
    generation = 0;
    constructor(view, type, frame, patch) {
        this.view = view;
        this.type = type;
        this.model = frame;
        const owner = {};
        for (const [key, source] of patch)
            if (typeof source !== 'number')
                this.bindings.set(key, { source, owner });
        this.painter = (factory ?? platformPainter)(view, type);
        view.on('unloaded', this.unloaded);
        view.on('loaded', this.loaded);
        view.on('layoutChanged', this.resized);
        Application.on(Application.suspendEvent, this.appSuspended);
        Application.on(Application.resumeEvent, this.appResumed);
        this.subscribe();
        this.render();
    }
    get inactive() {
        return this.removed || this._suspended || this.background || this.unloadedView;
    }
    patch() {
        return new Map([...this.bindings].map(([key, entry]) => [key, entry.source]));
    }
    base() {
        const run = this.running;
        const elapsed = run?.clock.time() ?? 0;
        const model = cloneFrame(this.model);
        return {
            remaining: run ? Math.max(0, run.track.end - elapsed) : 0,
            elapsed: () => (run ? Math.max(0, run.clock.time() - elapsed) : 0),
            at: (delta) => {
                const frame = cloneFrame(model);
                if (run) {
                    const sample = mix(run.from, run.to, run.track.valueAt(elapsed + delta), reducedMotion());
                    for (const key of run.keys)
                        if (!run.masked.has(key))
                            put(frame, key, take(sample, key));
                }
                return frame;
            },
        };
    }
    presented() {
        if (this.inactive)
            return cloneFrame(this.model);
        try {
            return gradientProgram(this.base(), this.patch()).current;
        }
        catch {
            return (this.program?.at(Math.min(this.program.duration, this.program.elapsed())) ??
                cloneFrame(this.model));
        }
    }
    clearPlayer() {
        this.generation++;
        this.cancelWindow?.();
        this.cancelWindow = undefined;
        const player = this.player;
        this.player = undefined;
        player?.cancel();
    }
    unsubscribe() {
        for (const release of this.releases)
            release();
        this.releases = [];
    }
    subscribe() {
        this.unsubscribe();
        if (this.inactive)
            return;
        const sources = new Map();
        for (const { source } of this.bindings.values())
            sources.set(source.identity, source);
        this.releases = [...sources.values()].map((source) => source.subscribe(this.changed));
    }
    changed = () => {
        if (this.inactive)
            return;
        try {
            this.render();
        }
        catch (error) {
            // A later invalid source must not throw through its other consumers or leave
            // half of a compound frame painted. Hold the last compiled frame and detach.
            this.stop();
            Trace.write(`Jolt gradient binding stopped: ${String(error)}`, Trace.categories.Error, Trace.messageType.error);
        }
    };
    render() {
        if (this.inactive)
            return;
        const prepared = gradientProgram(this.base(), this.patch());
        this.clearPlayer();
        this.program = prepared;
        const painter = this.painter;
        if (!painter)
            return;
        const run = this.running;
        if (run && !this.bindings.size && !run.masked.size) {
            const generation = this.generation;
            this.player = painter.play(run.track.values.map((p) => mix(run.from, run.to, p, reducedMotion())), run.track.times, {
                duration: run.track.duration,
                delay: run.track.delay,
                repeat: run.track.repeat,
                reverse: run.track.reverse,
            }, (completed) => {
                if (generation === this.generation && this.running === run)
                    this.finish(run, completed);
            });
            // Concrete playback retains its existing API; bindings always use native control.
            if (run.clock.time() > 1)
                this.player.control?.(run.clock.time(), false);
            return;
        }
        if (prepared.duration <= 0) {
            painter.paint(prepared.current);
            return;
        }
        const generation = this.generation;
        this.player = painter.play(prepared.frames, prepared.times, { duration: prepared.duration, delay: 0, repeat: 0, reverse: false }, () => { });
        this.player.control?.(prepared.elapsed(), false);
        // Only long compound windows need a boundary callback; each source sends its
        // own completion/control notifications. There is no observer frame subscription.
        if (prepared.remaining > prepared.duration)
            this.cancelWindow = getDriver().after(Math.max(1, prepared.duration - prepared.elapsed()), () => {
                if (generation === this.generation)
                    this.changed();
            });
    }
    animate(values, transition) {
        this.assertActive();
        const from = this.presented();
        const to = resolve(from, values, true);
        const patch = gradientPatch(values, from.colors.length);
        const resolved = typeof transition === 'string' ? springOf(transition) : (transition ?? {});
        const track = createTrack('opacity', [0, 1], resolveTransition(resolved, 'opacity', 2), 0);
        this.cancelRunning();
        this.model = from;
        for (const key of patch.keys())
            this.bindings.delete(key);
        this.subscribe();
        let settle;
        const finished = new Promise((resolve) => {
            settle = resolve;
        });
        const driver = getDriver();
        const run = {
            from,
            to,
            track,
            keys: new Set(patch.keys()),
            masked: new Set(),
            clock: driver.clock?.(track.end) ?? createClock(() => driver.now()),
            settle,
        };
        const animation = {
            finished,
            stop: () => {
                if (this.running !== run)
                    return;
                this.model = this.presented();
                this.cancelRunning();
                this.render();
            },
            then: (onfulfilled, onrejected) => finished.then(onfulfilled, onrejected),
        };
        this.running = run;
        if (track.end === 0 || !this.painter)
            this.finish(run, true);
        else {
            this.render();
            if (Number.isFinite(track.end))
                run.cancelEnd = driver.after(Math.max(1, track.end - run.clock.time()), () => this.finish(run, true));
        }
        return animation;
    }
    finish(run, completed) {
        if (this.running !== run)
            return;
        const frame = completed
            ? mix(run.from, run.to, run.track.to, reducedMotion())
            : this.presented();
        for (const key of run.keys)
            if (!run.masked.has(key))
                put(this.model, key, take(frame, key));
        this.running = undefined;
        run.cancelEnd?.();
        run.clock.cancel();
        this.clearPlayer();
        run.settle(completed);
        this.render();
    }
    cancelRunning() {
        const run = this.running;
        this.running = undefined;
        run?.cancelEnd?.();
        run?.clock.cancel();
        this.clearPlayer();
        run?.settle(false);
    }
    bind(values) {
        this.assertActive();
        const held = this.presented();
        const patch = gradientPatch(values, held.colors.length);
        const candidate = this.patch();
        const count = values.colors?.length ?? held.colors.length;
        const structural = count !== held.colors.length;
        if (structural) {
            held.colors.length = held.stops.length = count;
            for (const key of candidate.keys())
                if (key.startsWith('color:') || key.startsWith('stop:'))
                    candidate.delete(key);
        }
        for (const [key, value] of patch)
            candidate.set(key, value);
        const prepared = gradientProgram({ at: () => held, remaining: 0, elapsed: () => 0 }, candidate);
        // Validation/sampling above is transactional. Only now may ownership change.
        const owner = {};
        if (structural) {
            for (const key of this.bindings.keys())
                if (key.startsWith('color:') || key.startsWith('stop:'))
                    this.bindings.delete(key);
            for (const key of this.running?.keys ?? [])
                if (key.startsWith('color:') || key.startsWith('stop:'))
                    this.running.masked.add(key);
        }
        this.model = prepared.current;
        for (const [key, source] of patch) {
            this.running?.masked.add(key);
            if (typeof source === 'number')
                this.bindings.delete(key);
            else
                this.bindings.set(key, { source, owner });
        }
        this.subscribe();
        this.render();
        return () => {
            if (this.removed)
                return;
            const keys = [...this.bindings]
                .filter(([, entry]) => entry.owner === owner)
                .map(([key]) => key);
            if (!keys.length)
                return;
            const current = this.presented();
            for (const key of keys) {
                put(this.model, key, take(current, key));
                this.bindings.delete(key);
            }
            this.subscribe();
            this.render();
        };
    }
    set(values) {
        this.assertActive();
        const from = this.presented();
        resolve(from, values, false);
        gradientPatch(values, from.colors.length);
        this.cancelRunning();
        this.model = from;
        this.bind(values);
    }
    stop() {
        if (this.removed)
            return;
        const frame = this.presented();
        this.bindings.clear();
        this.unsubscribe();
        this.cancelRunning();
        this.model = frame;
        this.program = undefined;
        this.painter?.paint(frame);
    }
    hold() {
        this.model = this.presented();
        this.cancelRunning();
        this.unsubscribe();
        this.painter?.paint(this.model);
    }
    get suspended() {
        return this._suspended;
    }
    suspend() {
        if (!this._suspended && !this.removed) {
            this.hold();
            this._suspended = true;
        }
    }
    resume() {
        if (this._suspended && !this.removed) {
            this._suspended = false;
            this.subscribe();
            this.changed();
        }
    }
    unloaded = () => {
        if (this.removed)
            return;
        this.hold();
        this.unloadedView = true;
        this.painter?.remove();
        this.painter = undefined;
    };
    loaded = () => {
        if (this.removed)
            return;
        this.unloadedView = false;
        this.painter ??= (factory ?? platformPainter)(this.view, this.type);
        this.subscribe();
        this.changed();
    };
    resized = () => {
        if (this.bindings.size || this.running)
            this.changed();
    };
    appSuspended = () => {
        if (!this.background && !this.removed) {
            this.hold();
            this.background = true;
        }
    };
    appResumed = () => {
        if (this.background && !this.removed) {
            this.background = false;
            this.subscribe();
            this.changed();
        }
    };
    remove() {
        if (this.removed)
            return;
        this.unsubscribe();
        this.cancelRunning();
        this.bindings.clear();
        this.removed = true;
        this.view.off('unloaded', this.unloaded);
        this.view.off('loaded', this.loaded);
        this.view.off('layoutChanged', this.resized);
        Application.off(Application.suspendEvent, this.appSuspended);
        Application.off(Application.resumeEvent, this.appResumed);
        this.painter?.remove();
        this.painter = undefined;
    }
    assertActive() {
        if (this.removed)
            throw new Error(process.env.NODE_ENV !== 'production' ? 'This gradient was removed.' : joltErrorCode("JDUA0R0"));
    }
}
function springOf(name) {
    const spring = springs[name];
    if (!spring || !Object.hasOwn(springs, name))
        throw new Error(process.env.NODE_ENV !== 'production' ? `Unknown spring "${name}".` : joltErrorCode("J2I45DQ"));
    return spring;
}
/** Validates values and fills in what they leave out from `base`. */
function resolve(base, values, sameCount) {
    if (!values || typeof values !== 'object')
        throw new TypeError(process.env.NODE_ENV !== 'production' ? 'Gradient values must be an object.' : joltErrorCode("JEUDX91"));
    const colors = values.colors ? values.colors.map(parseColor) : base.colors;
    if (colors.length < 2 || colors.length > 8)
        throw new RangeError(process.env.NODE_ENV !== 'production' ? 'A gradient needs between two and eight colors.' : joltErrorCode("JYJGXJ7"));
    if (sameCount && values.colors && colors.length !== base.colors.length)
        throw new RangeError(process.env.NODE_ENV !== 'production' ? `Animating a gradient keeps its ${base.colors.length} colors; use set() to change the count.` : joltErrorCode("JHQTOTU"));
    const stops = values.stops
        ? [...values.stops]
        : values.colors || base.stops.length !== colors.length
            ? colors.map((_, i) => i / (colors.length - 1))
            : base.stops;
    if (stops.length !== colors.length ||
        stops.some((stop, i) => !Number.isFinite(stop) || stop < 0 || stop > 1 || stop < (stops[i - 1] ?? 0)))
        throw new RangeError(process.env.NODE_ENV !== 'production' ? 'Gradient stops need one value per color, from 0 to 1, without going back.' : joltErrorCode("JGQXKFY"));
    const angle = values.angle ?? base.angle;
    const x = values.center?.x ?? base.x;
    const y = values.center?.y ?? base.y;
    const radius = values.radius ?? base.radius;
    for (const [name, value] of [
        ['angle', angle],
        ['center', x],
        ['center', y],
        ['radius', radius],
    ])
        if (!Number.isFinite(value))
            throw new RangeError(process.env.NODE_ENV !== 'production' ? `Invalid gradient ${name}: ${value}.` : joltErrorCode("JWO3ECS"));
    if (radius < 0)
        throw new RangeError(process.env.NODE_ENV !== 'production' ? `Gradient radius must not be negative, got ${radius}.` : joltErrorCode("J1IHA1X"));
    return { colors, stops, angle, x, y, radius };
}
/** One frame between two states. Geometry follows the curve, overshoot included; colors and stops stay between their ends. */
export function mix(from, to, progress, reduced = false) {
    const p = Math.min(Math.max(progress, 0), 1);
    const g = reduced ? 1 : progress;
    const lerp = (a, b, t) => a + (b - a) * t;
    return {
        colors: to.colors.map((color, i) => colorMixer(from.colors[i] ?? color, color)(p)),
        stops: to.stops.map((stop, i) => lerp(from.stops[i] ?? stop, stop, p)),
        angle: lerp(from.angle, to.angle, g),
        x: lerp(from.x, to.x, g),
        y: lerp(from.y, to.y, g),
        radius: Math.max(0, lerp(from.radius, to.radius, g)),
    };
}
/**
 * The points a platform gradient needs, in unit coordinates of a `width` × `height` box.
 * Linear follows CSS: the line runs through the center at `angle` and is long enough
 * for the corners to get the first and last colors.
 */
export function gradientPoints(type, frame, width, height) {
    const radians = (frame.angle * Math.PI) / 180;
    const sin = Math.sin(radians);
    const cos = Math.cos(radians);
    if (type === 'linear') {
        // Core Animation keeps an axial gradient's bands square to its line in unit space, so
        // on a box that isn't square the line leans to keep them square to `angle` on screen.
        const ux = height > 0 ? sin / height : 0;
        const uy = width > 0 ? -cos / width : 0;
        const squared = ux * ux + uy * uy;
        const reach = squared > 0 ? (Math.abs(ux) + Math.abs(uy)) / (2 * squared) : 0;
        return {
            start: { x: 0.5 - ux * reach, y: 0.5 - uy * reach },
            end: { x: 0.5 + ux * reach, y: 0.5 + uy * reach },
        };
    }
    const center = { x: frame.x, y: frame.y };
    const shorter = Math.min(width, height);
    if (type === 'radial') {
        const r = frame.radius * shorter;
        return {
            start: center,
            end: {
                x: center.x + (width > 0 ? r / width : 0),
                y: center.y + (height > 0 ? r / height : 0),
            },
        };
    }
    return {
        start: center,
        end: {
            x: center.x + (width > 0 ? (sin * shorter) / (2 * width) : 0),
            y: center.y + (height > 0 ? (-cos * shorter) / (2 * height) : 0),
        },
    };
}
import { errorCode as joltErrorCode } from './core/error-code.js'
//# sourceMappingURL=gradient.js.map