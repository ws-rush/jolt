import { nativeGestureEndpoints } from './gesture-relations-native.js';
import { registerGestureEndpoints, } from './core/gesture-relations.js';
import { Application, isIOS, GestureEvents, GestureTypes, } from '@nativescript/core';
import { toView } from './animate.js';
import { DEFAULT_FRICTION } from './decay.js';
import { DragInput } from './drag-input.js';
import { clampDrag, PREDICTION_TIMEOUT, solveDragRelease, } from './drag-physics.js';
import { resistDrag, resumeDrag } from './core/drag-resistance.js';
import { baseValue, currentValue, setBase, stopBase, ViewAnimation, } from './engine.js';
import { asRoot, isMotionValue } from './motion-value.js';
import { createTrack } from './track.js';
import { checkTouchPrediction, touchPrediction, } from './touch-prediction.js';
const owners = new WeakMap();
function settings(options) {
    if (!options || typeof options !== 'object')
        throw new TypeError(process.env.NODE_ENV !== 'production' ? 'Drag options must be an object.' : joltErrorCode("J6V8ZW1"));
    const axis = options.axis ?? 'both';
    if (!['x', 'y', 'both'].includes(axis))
        throw new TypeError(process.env.NODE_ENV !== 'production' ? 'Drag axis must be x, y or both.' : joltErrorCode("J81T891"));
    const value = 'value' in options ? options.value : undefined;
    if (value !== undefined && !isMotionValue(value))
        throw new TypeError(process.env.NODE_ENV !== 'production' ? 'Drag value must be a motion value.' : joltErrorCode("JALYLGW"));
    if (value !== undefined && axis === 'both')
        throw new TypeError(process.env.NODE_ENV !== 'production' ? 'Dragging a motion value needs axis "x" or "y".' : joltErrorCode("JF6XP9Q"));
    const friction = options.friction ?? DEFAULT_FRICTION;
    if (!Number.isFinite(friction) || friction <= 0 || friction >= 1)
        throw new RangeError(process.env.NODE_ENV !== 'production' ? 'Drag friction must be between 0 and 1 exclusively.' : joltErrorCode("J84J3CA"));
    if (options.rubberband !== undefined && typeof options.rubberband !== 'boolean')
        throw new TypeError(process.env.NODE_ENV !== 'production' ? 'Drag rubberband must be boolean.' : joltErrorCode("J9B44EO"));
    if (options.predict !== undefined && typeof options.predict !== 'boolean')
        throw new TypeError(process.env.NODE_ENV !== 'production' ? 'Drag predict must be boolean.' : joltErrorCode("JHNOHDI"));
    if (options.predict)
        checkTouchPrediction();
    const bounds = options.bounds ?? {};
    if (typeof bounds !== 'object' ||
        Array.isArray(bounds) ||
        Object.entries(bounds).some(([key, value]) => !['left', 'right', 'top', 'bottom'].includes(key) ||
            (value !== undefined && !Number.isFinite(value))))
        throw new RangeError(process.env.NODE_ENV !== 'production' ? 'Drag bounds must have finite left/right/top/bottom edges.' : joltErrorCode("JGW84KU"));
    const x = [
        bounds.left ?? -Infinity,
        bounds.right ?? Infinity,
    ];
    const y = [
        bounds.top ?? -Infinity,
        bounds.bottom ?? Infinity,
    ];
    if (x[0] > x[1] || y[0] > y[1])
        throw new RangeError(process.env.NODE_ENV !== 'production' ? 'Drag bounds must be ordered.' : joltErrorCode("J8IDVRB"));
    const snap = options.snap;
    const shared = Array.isArray(snap);
    if (snap !== undefined &&
        !shared &&
        (!snap ||
            typeof snap !== 'object' ||
            Object.keys(snap).some((key) => key !== 'x' && key !== 'y')))
        throw new TypeError(process.env.NODE_ENV !== 'production' ? 'Drag snap must be an array or x/y arrays.' : joltErrorCode("JNSTVWS"));
    const stops = (value, range) => {
        if (value === undefined)
            return undefined;
        if (!Array.isArray(value) ||
            !value.length ||
            ![...value].every((n) => Number.isFinite(n) && n >= range[0] && n <= range[1]))
            throw new RangeError(process.env.NODE_ENV !== 'production' ? 'Drag snap needs nonempty finite positions within bounds.' : joltErrorCode("JINLN63"));
        return [...value];
    };
    const perAxis = snap;
    const axes = axis === 'both' ? ['x', 'y'] : [axis];
    const curves = Object.fromEntries(['x', 'y'].map((key) => [
        key,
        {
            type: 'drag',
            velocity: 0,
            friction,
            bounds: key === 'x' ? x : y,
            snap: stops(shared && axes.includes(key) ? snap : perAxis?.[key], key === 'x' ? x : y),
            rubberband: options.rubberband ?? false,
        },
    ]));
    const callbacks = {
        onStart: options.onStart,
        onMove: options.onMove,
        onRelease: options.onRelease,
        onCancel: options.onCancel,
        onSettle: options.onSettle,
    };
    for (const callback of Object.values(callbacks))
        if (callback !== undefined && typeof callback !== 'function')
            throw new TypeError(process.env.NODE_ENV !== 'production' ? 'Drag callbacks must be functions.' : joltErrorCode("JPC3TN2"));
    const handle = options.handle === undefined ? undefined : toView(options.handle);
    return {
        axes,
        curves,
        value: value && asRoot(value),
        handle,
        predict: options.predict ?? false,
        callbacks,
    };
}
function inside(view, handle) {
    for (let node = handle.parent; node; node = node.parent)
        if (node === view)
            return true;
    return false;
}
export function drag(target, options = {}) {
    return createDrag(target, options);
}
/** Internal adapter hook: inspect the final input before native release motion changes model values. */
export function dragBeforeRelease(target, options, beforeRelease) {
    return createDrag(target, options, beforeRelease);
}
function createDrag(target, options, beforeRelease) {
    const view = toView(target);
    const config = settings(options); // Invalid replacements leave the existing owner intact.
    if (config.handle && !inside(view, config.handle))
        throw new TypeError(process.env.NODE_ENV !== 'production' ? 'A drag handle must be a descendant of the dragged view.' : joltErrorCode("J3LOB29"));
    const previous = owners.get(view);
    const controller = new DragController(view, config, beforeRelease);
    owners.set(view, controller);
    // onCancel may synchronously install another drag. The most recent owner wins.
    try {
        previous?.dispose();
    }
    catch (error) {
        controller.dispose();
        throw error;
    }
    return controller;
}
class DragController {
    view;
    config;
    beforeRelease;
    active = false;
    disabled = false;
    destroyed = false;
    background = false;
    attached = false;
    blocked = false;
    generation = 0;
    release;
    input = new DragInput();
    origin = { x: 0, y: 0 };
    delta = { x: 0, y: 0, velocityX: 0, velocityY: 0 };
    last = { x: 0, y: 0, velocityX: 0, velocityY: 0 };
    lengths = { x: 200, y: 200 };
    relationPeers;
    inputGate;
    prediction;
    predictionTimer;
    panRecognizer;
    surface;
    constructor(view, config, beforeRelease) {
        this.view = view;
        this.config = config;
        this.beforeRelease = beforeRelease;
        this.surface = config.handle ?? view;
        registerGestureEndpoints(this, (kind = 'pan') => this.endpoint(kind));
        for (const node of new Set([view, this.surface])) {
            node.on('loaded', this.attach);
            node.on('unloaded', this.unload);
        }
        Application.on(Application.suspendEvent, this.suspend);
        Application.on(Application.resumeEvent, this.resume);
        this.attach();
    }
    get dragging() {
        return this.active;
    }
    get settling() {
        return !!this.release;
    }
    get paused() {
        return this.disabled;
    }
    get disposed() {
        return this.destroyed;
    }
    get position() {
        const value = this.config.value;
        if (value)
            return { x: 0, y: 0, [this.config.axes[0]]: value.base() };
        return { x: currentValue(this.view, 'x'), y: currentValue(this.view, 'y') };
    }
    cancel = () => {
        const wasActive = this.active;
        this.active = false;
        this.blocked = true;
        this.generation++;
        const release = this.release;
        this.release = undefined;
        release?.stop();
        this.input.reset();
        if (wasActive)
            this.config.callbacks.onCancel?.({ ...this.last, velocityX: 0, velocityY: 0 });
    };
    pause = () => {
        if (this.destroyed || this.disabled)
            return;
        this.disabled = true;
        this.detach();
    };
    play = () => {
        if (this.destroyed)
            return;
        this.disabled = false;
        this.attach();
    };
    dispose = () => {
        if (this.destroyed)
            return;
        this.destroyed = true;
        for (const node of new Set([this.view, this.surface])) {
            node.off('loaded', this.attach);
            node.off('unloaded', this.unload);
        }
        Application.off(Application.suspendEvent, this.suspend);
        Application.off(Application.resumeEvent, this.resume);
        if (owners.get(this.view) === this)
            owners.delete(this.view);
        this.detach();
    };
    attach = () => {
        if (this.attached ||
            this.destroyed ||
            this.disabled ||
            this.background ||
            !this.view.isLoaded ||
            !this.surface.isLoaded)
            return;
        this.blocked = false;
        if (this.config.predict)
            this.prediction = touchPrediction(this.surface);
        this.attached = true;
        this.surface.on('touch', this.touch);
        this.surface.on(GestureEvents.gestureAttached, this.gestureAttached);
        this.surface.on('pan', this.pan);
        this.surface.off(GestureEvents.gestureAttached, this.gestureAttached);
    };
    gestureAttached = (event) => {
        const attached = event;
        if (attached.type === GestureTypes.pan)
            this.panRecognizer = attached.ios;
    };
    endpoint(kind) {
        if (kind !== 'pan' || !this.attached)
            throw new TypeError(process.env.NODE_ENV !== 'production' ? 'Drag needs a mounted pan recognizer.' : joltErrorCode("J3MQEZ2"));
        if (!this.relationPeers) {
            if (!isIOS)
                this.inputGate = new org.rafaelaugusto.jolt.GestureInput(this.surface.nativeViewProtected, this.surface
                    .touchListener ?? null, 'pan', this.config.axes.length === 2 ? 'both' : this.config.axes[0]);
            this.relationPeers = nativeGestureEndpoints(() => isIOS ? (this.panRecognizer ?? null) : this.inputGate.recognizer());
        }
        return this.relationPeers.endpoint(kind);
    }
    detach = () => {
        this.relationPeers?.dispose();
        this.relationPeers = undefined;
        this.inputGate?.dispose();
        this.inputGate = undefined;
        this.panRecognizer = undefined;
        this.prediction?.dispose();
        this.prediction = undefined;
        if (this.predictionTimer !== undefined)
            clearTimeout(this.predictionTimer);
        this.predictionTimer = undefined;
        this.attached = false;
        this.surface.off('touch', this.touch);
        this.surface.off('pan', this.pan);
        this.cancel();
    };
    shift = (x, y) => {
        if (!this.active || this.destroyed || !Number.isFinite(x) || !Number.isFinite(y))
            return;
        this.origin = { x: this.origin.x + x, y: this.origin.y + y };
        this.place();
    };
    unload = () => this.detach();
    suspend = () => {
        this.background = true;
        this.detach();
    };
    resume = () => {
        this.background = false;
        this.attach();
    };
    touch = (data) => {
        const event = data;
        this.prediction?.touch(event);
        if (event.action === 'down') {
            this.cancel();
            this.blocked = false;
            this.input.touch(event, this.view);
        }
        else if (event.action === 'cancel')
            this.cancel();
    };
    pan = (data) => {
        const event = data;
        if (!this.attached || this.destroyed || this.disabled || this.background)
            return;
        if (this.view.isEnabled === false ||
            this.surface.isEnabled === false ||
            (this.surface !== this.view && !inside(this.view, this.surface))) {
            this.cancel();
            return;
        }
        if (event.state === 1)
            this.input.reset();
        const input = this.input.read(event, this.view);
        if (input.cancelled) {
            this.cancel();
            return;
        }
        if (this.blocked)
            return;
        if (event.state === 1) {
            this.cancel();
            if (!this.attached || this.destroyed || this.disabled)
                return;
            this.blocked = false;
            const value = this.config.value;
            if (value) {
                value.stopBase();
                this.origin = this.position;
            }
            else {
                // Claim just the enabled axes, preserving the native presentation on takeover.
                stopBase(this.view, this.config.axes);
                this.origin = { x: baseValue(this.view, 'x'), y: baseValue(this.view, 'y') };
            }
            const size = this.view.parent?.getActualSize() ??
                this.view.getActualSize();
            this.lengths = {
                x: Math.max(1, size.width || 200),
                y: Math.max(1, size.height || 200),
            };
            this.active = true;
            this.last = { ...this.origin, velocityX: 0, velocityY: 0 };
            for (const axis of this.config.axes) {
                const curve = this.config.curves[axis];
                if (!curve.rubberband)
                    continue;
                const resumed = resumeDrag(this.origin[axis], curve.bounds, this.lengths[axis]);
                this.origin[axis] = resumed.origin;
                this.lengths[axis] = resumed.length;
            }
            this.input.read(event, this.view);
            this.emit(() => this.config.callbacks.onStart?.({ ...this.last }));
        }
        if (!this.active)
            return;
        const generation = this.generation;
        if (Number.isFinite(input.x) && Number.isFinite(input.y)) {
            this.delta = {
                x: input.x,
                y: input.y,
                velocityX: input.velocityX,
                velocityY: input.velocityY,
            };
            const ahead = event.state === 2 && this.prediction ? this.prediction.offset(event) : undefined;
            this.place(ahead);
            this.expirePrediction(ahead);
            if (event.state !== 3)
                this.emit(() => this.config.callbacks.onMove?.({ ...this.last }));
        }
        if (!this.active || generation !== this.generation)
            return;
        if (event.state === 3)
            this.emit(() => {
                this.beforeRelease?.();
                if (this.active && generation === this.generation)
                    this.finish();
            });
    };
    /** A finger that stops sends no more moves, so a prediction falls back to the real touch. */
    expirePrediction(ahead) {
        if (this.predictionTimer !== undefined)
            clearTimeout(this.predictionTimer);
        this.predictionTimer = undefined;
        if (!ahead?.x && !ahead?.y)
            return;
        const generation = this.generation;
        this.predictionTimer = setTimeout(() => {
            this.predictionTimer = undefined;
            if (this.active && generation === this.generation)
                this.place();
        }, PREDICTION_TIMEOUT);
    }
    /** Writes the real position, or the predicted one when `ahead` is given; events keep the real one. */
    place(ahead) {
        const input = this.delta;
        const position = { x: this.last.x, y: this.last.y };
        let vx = 0, vy = 0;
        for (const axis of this.config.axes) {
            const curve = this.config.curves[axis];
            const raw = this.origin[axis] + input[axis];
            const distance = raw - clampDrag(raw, curve.bounds);
            const resistance = distance === 0
                ? 1
                : curve.rubberband
                    ? 0.55 / (1 + Math.abs(distance) / this.lengths[axis]) ** 2
                    : 0;
            const bound = (value) => curve.rubberband
                ? resistDrag(value, curve.bounds, this.lengths[axis])
                : clampDrag(value, curve.bounds);
            position[axis] = bound(raw);
            const shown = ahead && Number.isFinite(ahead[axis]) ? bound(raw + ahead[axis]) : position[axis];
            if (axis === 'x')
                vx = input.velocityX * resistance;
            else
                vy = input.velocityY * resistance;
            if (this.config.value)
                this.config.value.setBase(shown);
            else {
                stopBase(this.view, [axis]);
                setBase(this.view, axis, shown);
            }
        }
        this.last = { ...position, velocityX: vx, velocityY: vy };
    }
    emit(callback) {
        try {
            callback();
        }
        catch (error) {
            // A failing application callback must not leave live input or an orphaned fling.
            this.active = false;
            this.dispose();
            throw error;
        }
    }
    finish() {
        this.active = false;
        const generation = ++this.generation;
        const event = { ...this.last };
        const target = { x: event.x, y: event.y };
        const plans = this.config.axes.map((axis) => {
            const curve = {
                ...this.config.curves[axis],
                velocity: axis === 'x' ? event.velocityX : event.velocityY,
            };
            target[axis] = solveDragRelease(event[axis], curve).to;
            return {
                property: axis,
                keyframes: [null, null],
                transition: { curve, delay: 0, repeat: 0, reverse: false },
            };
        });
        const [axis] = this.config.axes;
        const value = this.config.value;
        const animation = value
            ? value.playTrack(createTrack(axis, [event[axis]], plans[0].transition, 0))
            : new ViewAnimation(this.view, plans);
        this.release = animation;
        void animation.finished.then((finished) => {
            if (generation !== this.generation || this.destroyed)
                return;
            this.release = undefined;
            if (finished)
                this.config.callbacks.onSettle?.({ ...target });
        });
        this.emit(() => this.config.callbacks.onRelease?.({ ...event, target, animation }));
    }
}
import { errorCode as joltErrorCode } from './core/error-code.js'
//# sourceMappingURL=drag.js.map