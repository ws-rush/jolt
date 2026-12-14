import { Application } from '@nativescript/core';
export { drawBatch, drawingLimits } from './drawing.js';
import { toView } from '../animate.js';
import { parseColor } from '../color.js';
import { onReducedMotion, reducedMotion } from '../config.js';
import { TimedAnimation } from '../timed-animation.js';
import { createTrack, instantTrack } from '../track.js';
import { resolveTransition, springs, } from '../transition.js';
import { compatible, pathString, shapePath } from './path.js';
import { createShape } from './native.js';
import { mixFrame, } from './types.js';
const owners = new WeakMap();
function number(n, name, min, max) {
    if (!Number.isFinite(n) || n < min || n > max)
        throw new RangeError(process.env.NODE_ENV !== 'production' ? `${name} must be within ${min}..${max}.` : joltErrorCode("JYWEU4K"));
    return n;
}
function resolve(base, values) {
    if (!values ||
        typeof values !== 'object' ||
        Object.keys(values).some((k) => !['d', 'strokeStart', 'strokeEnd'].includes(k)))
        throw new TypeError(process.env.NODE_ENV !== 'production' ? 'Shape values accept d, strokeStart and strokeEnd.' : joltErrorCode("JRCVGEI"));
    const path = values.d === undefined ? base.path : shapePath(values.d);
    const start = number(values.strokeStart ?? base.start, 'strokeStart', 0, 1), end = number(values.strokeEnd ?? base.end, 'strokeEnd', 0, 1);
    if (path.contours > 1 && (start !== 0 || end !== 1))
        throw new RangeError(process.env.NODE_ENV !== 'production' ? 'Partial stroke drawing requires one continuous subpath. Compound paths can morph or draw their complete stroke.' : joltErrorCode("JJFD9XP"));
    return { path, start, end };
}
/** Draw an owned native vector surface over a view. Attaches once the view is loaded. */
export function shape(target, options) {
    if (!options || typeof options !== 'object')
        throw new TypeError(process.env.NODE_ENV !== 'production' ? 'Shape options are required.' : joltErrorCode("JRY233Z"));
    if (options.unload !== undefined &&
        options.unload !== 'stop' &&
        options.unload !== 'pause')
        throw new TypeError(process.env.NODE_ENV !== 'production' ? 'Shape unload must be stop or pause.' : joltErrorCode("JQTJ36E"));
    const frame = resolve({ path: shapePath(options.d), start: 0, end: 1 }, { strokeStart: options.strokeStart, strokeEnd: options.strokeEnd });
    const box = options.viewBox;
    if (!Array.isArray(box) || box.length !== 4)
        throw new TypeError(process.env.NODE_ENV !== 'production' ? 'viewBox needs [minX, minY, width, height].' : joltErrorCode("JYGREJA"));
    const viewBox = [
        number(box[0], 'viewBox x', -1000000, 1000000),
        number(box[1], 'viewBox y', -1000000, 1000000),
        number(box[2], 'viewBox width', 0.001, 1000000),
        number(box[3], 'viewBox height', 0.001, 1000000),
    ];
    const style = {
        viewBox,
        stroke: parseColor(options.stroke ?? '#202630'),
        fill: parseColor(options.fill ?? '#00000000'),
        width: number(options.strokeWidth ?? 2, 'strokeWidth', 0, 1000),
        cap: options.lineCap ?? 'round',
        join: options.lineJoin ?? 'round',
        rule: options.fillRule ?? 'nonzero',
    };
    if (!['butt', 'round', 'square'].includes(style.cap) ||
        !['miter', 'round', 'bevel'].includes(style.join) ||
        !['nonzero', 'evenodd'].includes(style.rule))
        throw new TypeError(process.env.NODE_ENV !== 'production' ? 'Invalid shape cap, join or fill rule.' : joltErrorCode("JY5641J"));
    const view = toView(target);
    if (owners.has(view))
        throw new Error(process.env.NODE_ENV !== 'production' ? 'This view already owns a shape. Dispose it first.' : joltErrorCode("JDK2IOJ"));
    return new ShapeOwner(view, style, frame, options.unload === 'pause');
}
class ShapeOwner {
    view;
    style;
    frame;
    retainOnUnload;
    disposed = false;
    painter;
    native;
    active;
    resumePlayback = false;
    manualSuspension = false;
    backgrounded = Application.suspended;
    offReduced;
    constructor(view, style, frame, retainOnUnload = false) {
        this.view = view;
        this.style = style;
        this.frame = frame;
        this.retainOnUnload = retainOnUnload;
        if (view.isLoaded && view.nativeViewProtected)
            this.attach();
        owners.set(view, this);
        view.on('loaded', this.layout);
        view.on('layoutChanged', this.layout);
        view.on('unloaded', this.unload);
        Application.on(Application.suspendEvent, this.background);
        Application.on(Application.resumeEvent, this.foreground);
        this.offReduced = onReducedMotion((value) => {
            if (!value || !this.active)
                return;
            const destination = this.active.to;
            this.stop();
            this.frame = destination;
            this.painter?.paint(destination);
        });
    }
    alive() {
        if (this.disposed)
            throw new Error(process.env.NODE_ENV !== 'production' ? 'Shape has been disposed.' : joltErrorCode("JIALY0V"));
    }
    attach() {
        this.native = this.view.nativeViewProtected;
        this.painter = createShape(this.view, this.style, this.frame);
    }
    layout = () => {
        if (this.disposed || !this.view.isLoaded || !this.view.nativeViewProtected)
            return;
        if (this.native && this.native !== this.view.nativeViewProtected)
            this.unload();
        if (!this.painter) {
            this.attach();
            if (this.active && !this.active.started)
                this.begin();
            else if (this.active) {
                const { from, to, track, animation } = this.active;
                this.painter.play(from, to, track);
                this.painter.control(animation.time, true);
            }
        }
        this.painter.resize();
        if (!this.suspended && this.resumePlayback) {
            this.active?.animation.play();
            this.resumePlayback = false;
        }
    };
    begin() {
        const { from, to, track, animation } = this.active;
        this.active.started = true;
        if (track.end > 0) {
            this.painter.play(from, to, track);
            animation.seekTime(0);
        }
        else {
            this.frame = to;
            this.painter.paint(to);
        }
        animation.start();
        if (this.suspended)
            this.holdPlayback();
    }
    unload = () => {
        if (this.retainOnUnload)
            this.holdPlayback();
        if ((this.suspended || this.resumePlayback || this.retainOnUnload) && this.active)
            this.frame = this.painter?.read() ?? this.frame;
        else
            this.stop();
        this.painter?.dispose();
        this.painter = undefined;
        this.native = undefined;
    };
    background = () => {
        if (this.backgrounded)
            return;
        const held = this.suspended;
        this.backgrounded = true;
        if (!held)
            this.holdPlayback();
    };
    foreground = () => {
        this.backgrounded = false;
        this.resumeIfReady();
    };
    get suspended() {
        return this.manualSuspension || this.backgrounded;
    }
    holdPlayback() {
        if (this.resumePlayback)
            return;
        this.resumePlayback = !!this.active && !this.active.animation.paused;
        if (this.resumePlayback)
            this.active.animation.pause();
    }
    resumeIfReady() {
        if (!this.suspended && this.painter) {
            if (this.resumePlayback)
                this.active?.animation.play();
            this.resumePlayback = false;
        }
    }
    suspend() {
        if (this.disposed || this.manualSuspension)
            return;
        const held = this.suspended;
        this.manualSuspension = true;
        if (!held)
            this.holdPlayback();
    }
    resume() {
        if (this.disposed)
            return;
        this.manualSuspension = false;
        this.resumeIfReady();
    }
    snapshot() {
        this.frame = this.painter?.read() ?? this.frame;
        return {
            d: pathString(this.frame.path),
            strokeStart: this.frame.start,
            strokeEnd: this.frame.end,
            attached: !!this.painter,
            nativeAnimations: this.painter?.animations() ?? 0,
            bounds: this.painter?.bounds() ?? null,
        };
    }
    set(values) {
        this.alive();
        const frame = resolve(this.painter?.read() ?? this.frame, values);
        this.stop();
        this.frame = frame;
        this.painter?.paint(frame);
    }
    animate(values, options = {}) {
        this.alive();
        const from = this.painter?.read() ?? this.frame, to = resolve(from, values);
        compatible(from.path, to.path);
        if (typeof options === 'string' && !Object.hasOwn(springs, options))
            throw new TypeError(process.env.NODE_ENV !== 'production' ? 'Unknown shape spring.' : joltErrorCode("J6X1NR9"));
        const settings = typeof options === 'string' ? springs[options] : options;
        if ('layer' in settings)
            throw new TypeError(process.env.NODE_ENV !== 'production' ? 'Shapes own one geometry/trim animation; named layers are not supported.' : joltErrorCode("JY6U7LF"));
        const transition = resolveTransition(settings, 'opacity', 2);
        const vector = (f) => [f.start, f.end, ...f.path.points];
        const a = vector(from), b = vector(to), delta = b.map((p, i) => p - a[i]), squared = delta.reduce((s, v) => s + v * v, 0);
        let velocity = 0;
        if (this.active && !this.active.animation.paused && squared) {
            const old = this.active, speed = old.track.velocityAt(old.animation.time), x = vector(old.from), y = vector(old.to);
            velocity =
                delta.reduce((s, v, i) => s + v * ((y[i] ?? 0) - (x[i] ?? 0)) * speed, 0) /
                    squared;
        }
        const track = reducedMotion()
            ? instantTrack('opacity', 1)
            : createTrack('opacity', [0, 1], transition, velocity);
        if (track.times.length * (a.length + 1) > 262144)
            throw new RangeError(process.env.NODE_ENV !== 'production' ? 'Shape animation exceeds the sampled geometry budget. Simplify the path or curve.' : joltErrorCode("JDJ8SRQ"));
        this.stop();
        let animation;
        animation = new TimedAnimation(track.end, track.arrival, (time, paused) => this.painter?.control(time, paused), (completed) => {
            this.frame = completed
                ? mixFrame(from, to, track.to)
                : (this.painter?.read() ?? this.frame);
            this.painter?.paint(this.frame);
            if (this.active?.animation === animation)
                this.active = undefined;
        });
        this.active = { animation, track, from, to, started: !!this.painter };
        try {
            if (!this.painter) {
                if (this.suspended)
                    this.holdPlayback();
                return animation;
            }
            if (track.end > 0)
                this.painter.play(from, to, track);
            else {
                this.frame = to;
                this.painter.paint(to);
            }
            animation.start();
            if (this.suspended && this.active)
                this.holdPlayback();
        }
        catch (e) {
            animation.stop();
            throw e;
        }
        return animation;
    }
    stop() {
        this.active?.animation.stop();
        this.resumePlayback = false;
    }
    dispose() {
        if (this.disposed)
            return;
        this.stop();
        this.unload();
        this.disposed = true;
        this.offReduced();
        this.view.off('loaded', this.layout);
        this.view.off('layoutChanged', this.layout);
        this.view.off('unloaded', this.unload);
        Application.off(Application.suspendEvent, this.background);
        Application.off(Application.resumeEvent, this.foreground);
        owners.delete(this.view);
    }
}
import { errorCode as joltErrorCode } from '../core/error-code.js'
//# sourceMappingURL=index.js.map