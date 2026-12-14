import { GestureArbiter, registerGestureEndpoints } from '../core/gesture-relations.js';
import { coordinateTouch, coordinatedCapture } from './gesture-coordination.js';
import { cancelPressContact } from './press.js';
import { finite } from './value.js';
import { DEFAULT_FRICTION } from '../core/decay.js';
import { PREDICTION_TIMEOUT, dragDestination, } from '../core/drag-physics.js';
import { resistDrag, resumeDrag } from '../core/drag-resistance.js';
import { renderedAncestors } from './geometry.js';
const clamp = (n, min = -Infinity, max = Infinity) => Math.min(max, Math.max(min, n));
export function dragOptions(options) {
    if (!options || typeof options !== 'object')
        throw new TypeError(process.env.NODE_ENV !== 'production' ? 'Expected drag options.' : joltErrorCode("JX533QB"));
    for (const key of Object.keys(options))
        if (![
            'axis',
            'bounds',
            'snap',
            'spring',
            'disabled',
            'release',
            'friction',
            'rubberband',
            'value',
            'handle',
            'dragFromPress',
            'predict',
            'onStart',
            'onMove',
            'onRelease',
            'onCancel',
            'onSettle',
        ].includes(key))
            throw new TypeError(process.env.NODE_ENV !== 'production' ? `Unsupported drag option: ${key}.` : joltErrorCode("JNSJ7TL"));
    const axis = options.axis ?? 'both';
    if (!['x', 'y', 'both'].includes(axis))
        throw new TypeError(process.env.NODE_ENV !== 'production' ? 'Invalid drag axis.' : joltErrorCode("J46A2J3"));
    if (options.disabled !== undefined && typeof options.disabled !== 'boolean')
        throw new TypeError(process.env.NODE_ENV !== 'production' ? 'disabled must be boolean.' : joltErrorCode("J8O7X4J"));
    if (options.dragFromPress !== undefined && typeof options.dragFromPress !== 'boolean')
        throw new TypeError(process.env.NODE_ENV !== 'production' ? 'dragFromPress must be boolean.' : joltErrorCode("JF9UXBY"));
    if (options.predict !== undefined && typeof options.predict !== 'boolean')
        throw new TypeError(process.env.NODE_ENV !== 'production' ? 'predict must be boolean.' : joltErrorCode("J48FBD6"));
    if (options.release !== undefined && !['spring', 'decay'].includes(options.release))
        throw new TypeError(process.env.NODE_ENV !== 'production' ? 'Invalid drag release mode.' : joltErrorCode("J19JOZ0"));
    const friction = options.friction ?? DEFAULT_FRICTION;
    if (!Number.isFinite(friction) || friction <= 0 || friction >= 1)
        throw new RangeError(process.env.NODE_ENV !== 'production' ? 'Drag friction must be between zero and one exclusively.' : joltErrorCode("JANS0OJ"));
    if (options.rubberband !== undefined && typeof options.rubberband !== 'boolean')
        throw new TypeError(process.env.NODE_ENV !== 'production' ? 'rubberband must be boolean.' : joltErrorCode("JNBY3US"));
    if (options.value && axis === 'both')
        throw new TypeError(process.env.NODE_ENV !== 'production' ? 'A value drag requires one axis.' : joltErrorCode("J3DIU4Q"));
    for (const name of ['onStart', 'onMove', 'onRelease', 'onCancel', 'onSettle'])
        if (options[name] !== undefined && typeof options[name] !== 'function')
            throw new TypeError(process.env.NODE_ENV !== 'production' ? `${name} must be a function.` : joltErrorCode("JUHZ9XU"));
    const bounds = { ...options.bounds };
    for (const [key, value] of Object.entries(bounds)) {
        if (!['left', 'right', 'top', 'bottom'].includes(key))
            throw new TypeError(process.env.NODE_ENV !== 'production' ? 'Invalid drag bound.' : joltErrorCode("JOYIYTC"));
        finite(value, key);
    }
    if ((bounds.left ?? -Infinity) > (bounds.right ?? Infinity) ||
        (bounds.top ?? -Infinity) > (bounds.bottom ?? Infinity))
        throw new RangeError(process.env.NODE_ENV !== 'production' ? 'Drag bounds must be ordered.' : joltErrorCode("J8IDVRB"));
    const snap = {};
    const inputSnap = Array.isArray(options.snap)
        ? Object.fromEntries((axis === 'both' ? ['x', 'y'] : [axis]).map((a) => [a, options.snap]))
        : options.snap;
    for (const [key, points] of Object.entries(inputSnap ?? {})) {
        if (!['x', 'y'].includes(key) || !Array.isArray(points) || !points.length)
            throw new TypeError(process.env.NODE_ENV !== 'production' ? 'Snap needs nonempty x/y arrays.' : joltErrorCode("J48Z2UO"));
        if (axis !== 'both' && key !== axis)
            throw new TypeError(process.env.NODE_ENV !== 'production' ? 'Snap positions must match the drag axis.' : joltErrorCode("JAXTPHR"));
        snap[key] = points.map((n) => finite(n, 'snap position'));
    }
    for (const key of ['x', 'y']) {
        const min = bounds[key === 'x' ? 'left' : 'top'] ?? -Infinity;
        const max = bounds[key === 'x' ? 'right' : 'bottom'] ?? Infinity;
        if (snap[key]?.some((n) => n < min || n > max))
            throw new RangeError(process.env.NODE_ENV !== 'production' ? 'Snap positions must be inside drag bounds.' : joltErrorCode("JOMKZCC"));
    }
    return { ...options, axis, bounds, snap, friction, spring: { ...options.spring } };
}
export function dragCurve(config, axis, velocity) {
    return {
        type: 'drag',
        velocity,
        friction: config.friction,
        bounds: [
            config.bounds[axis === 'x' ? 'left' : 'top'] ?? -Infinity,
            config.bounds[axis === 'x' ? 'right' : 'bottom'] ?? Infinity,
        ],
        snap: config.snap[axis],
        rubberband: config.rubberband ?? false,
    };
}
export function dragPlans(config, velocity) {
    const axes = config.axis === 'both' ? ['x', 'y'] : [config.axis];
    return axes.map((property) => ({
        property,
        source: property,
        frames: [null, null],
        relative: false,
        transition: {
            curve: dragCurve(config, property, velocity[property]),
            delay: 0,
            repeat: 0,
            reverse: false,
        },
    }));
}
const adapters = new WeakMap();
/** Internal adapter hook: offset an active contact without moving it under the pointer. */
export function shiftDrag(drag, delta) {
    adapters.get(drag)?.shift(delta);
}
/** Internal adapter hook: inspect the final input before release motion changes values. */
export function beforeDragRelease(drag, callback) {
    const adapter = adapters.get(drag);
    if (adapter)
        adapter.beforeRelease = callback;
}
const contains = (target, handle) => {
    for (const node of renderedAncestors(handle))
        if (node === target)
            return handle !== target;
    return false;
};
export function createDrag(target, input, host) {
    const options = dragOptions(input);
    const document = target.ownerDocument;
    const view = document.defaultView;
    const handle = options.handle ?? target;
    if (options.handle !== undefined &&
        (!(handle instanceof view.HTMLElement) ||
            handle.ownerDocument !== document ||
            !contains(target, handle)))
        throw new TypeError(process.env.NODE_ENV !== 'production' ? 'A drag handle must be an element inside the dragged element.' : joltErrorCode("J7BD4Q4"));
    const abort = new view.AbortController();
    const originalTouch = handle.style.touchAction;
    const touch = options.axis === 'x' ? 'pan-y' : options.axis === 'y' ? 'pan-x' : 'none';
    handle.style.touchAction = touch;
    let pointer, disabled = options.disabled ?? false, disposed = false, paused = false, settling = false;
    let start = { x: 0, y: 0 }, origin = start, latest = start, ahead = { x: 0, y: 0 }, aheadAt = 0;
    let moved = false, suppressUntil = 0;
    let samples = [];
    let animation;
    let admitted = false;
    let fromPress = false, pressPath = [], contactOrigin = origin;
    let releaseShared;
    const peer = new GestureArbiter(() => {
        // Preemption relinquishes this contact's movement before the winner starts.
        // Explicit cancel() retains its separate public freeze-at-current-position contract.
        if (pointer !== undefined && admitted && host.owns())
            host.write(contactOrigin, { x: 0, y: 0 });
        cancel();
    }, () => coordinateTouch(target));
    const initial = host.read();
    let resistance = { x: 200, y: 200 };
    const notify = (name, speed = { x: 0, y: 0 }, point = host.read()) => {
        try {
            options[name]?.({ ...point, velocity: speed });
        }
        catch (error) {
            host.error(error);
        }
    };
    const task = {
        read: () => {
            if (pointer !== undefined) {
                try {
                    host.validate();
                }
                catch (error) {
                    cancel();
                    throw error;
                }
            }
        },
        update: () => {
            if (pointer !== undefined)
                flush();
        },
    };
    const expiry = {
        update: () => {
            if (pointer === undefined || !admitted || (!ahead.x && !ahead.y))
                return false;
            if (view.performance.now() - aheadAt < PREDICTION_TIMEOUT)
                return true;
            ahead = { x: 0, y: 0 };
            host.write(position(), velocity(samples.at(-1)?.time ?? 0));
            return false;
        },
    };
    const blocked = (includePaused = true) => {
        if (disabled ||
            (includePaused && paused) ||
            disposed ||
            !target.isConnected ||
            target.ownerDocument !== document ||
            target.matches(':disabled') ||
            (handle !== target && (handle.matches(':disabled') || !contains(target, handle))))
            return true;
        for (const node of renderedAncestors(handle)) {
            if (node.hasAttribute('inert') ||
                node.getAttribute('aria-disabled') === 'true' ||
                node.getAttribute('aria-busy') === 'true')
                return true;
        }
        return false;
    };
    const position = (offset) => {
        const axis = (key) => {
            if ((key === 'x' && options.axis === 'y') || (key === 'y' && options.axis === 'x'))
                return origin[key];
            const value = origin[key] + latest[key] - start[key] + (offset?.[key] ?? 0);
            const bounds = dragCurve(options, key, 0).bounds;
            return options.rubberband
                ? resistDrag(value, bounds, resistance[key])
                : clamp(value, ...bounds);
        };
        return { x: axis('x'), y: axis('y') };
    };
    let contactTime = 0;
    const flush = () => {
        if (!admitted) {
            const dx = latest.x - start.x, dy = latest.y - start.y;
            if (options.axis !== 'both' &&
                Math.abs(options.axis === 'x' ? dy : dx) > 12 &&
                Math.abs(options.axis === 'x' ? dx : dy) < 8) {
                peer.fail();
                cancel();
                return;
            }
            if (Math.hypot(options.axis === 'y' ? 0 : dx, options.axis === 'x' ? 0 : dy) < 8)
                return;
            if (!peer.request(() => {
                admitted = true;
                host.begin(contactTime);
                if (fromPress && pointer !== undefined) {
                    if (peer.coordinated)
                        releaseShared = coordinatedCapture(document, pointer);
                    else
                        handle.setPointerCapture(pointer);
                    suppressUntil = Infinity;
                    for (const node of pressPath)
                        cancelPressContact(node, pointer);
                }
                if (pointer === undefined)
                    return;
                notify('onStart');
                host.scheduler.add(task);
            }))
                return;
            if (pointer === undefined)
                return;
        }
        if (blocked() || !host.owns()) {
            cancel();
            return;
        }
        const speed = velocity(samples.at(-1)?.time ?? 0);
        host.write(position(ahead), speed);
        notify('onMove', speed, position());
    };
    const releaseCapture = (id) => {
        if (releaseShared) {
            releaseShared();
            releaseShared = undefined;
            return;
        }
        if (handle.hasPointerCapture(id))
            handle.releasePointerCapture(id);
    };
    const stopRelease = () => {
        const current = animation;
        animation = undefined;
        settling = false;
        current?.stop();
    };
    const cancel = () => {
        const wasSettling = settling;
        stopRelease();
        if (pointer === undefined) {
            if (wasSettling)
                notify('onCancel');
            return;
        }
        const id = pointer;
        if (fromPress && admitted)
            suppressUntil = view.performance.now() + 500;
        pointer = undefined;
        admitted = false;
        peer.fail();
        host.scheduler.remove(task);
        host.scheduler.remove(expiry);
        try {
            host.cancel();
        }
        finally {
            releaseCapture(id);
            samples = [];
            pressPath = [];
            notify('onCancel');
        }
    };
    const capture = (event) => {
        latest = { x: event.clientX, y: event.clientY };
        moved ||= Math.hypot(latest.x - start.x, latest.y - start.y) > 3;
        const p = position(), time = event.timeStamp;
        const previous = samples.at(-1);
        if (!Number.isFinite(time) || (previous && time < previous.time))
            return;
        if (previous?.time === time)
            samples.pop();
        samples.push({ ...p, time });
        while (samples.length > 2 && samples[1].time < time - 80)
            samples.shift();
    };
    const velocity = (at) => {
        const first = samples[0], last = samples.at(-1);
        if (!first || !last || at - last.time > 80 || last.time - first.time < 8)
            return { x: 0, y: 0 };
        const dt = (last.time - first.time) / 1000;
        return {
            x: clamp((last.x - first.x) / dt, -5000, 5000),
            y: clamp((last.y - first.y) / dt, -5000, 5000),
        };
    };
    const destination = (p, speed) => {
        if (options.release === 'decay')
            return {
                x: dragDestination(p.x, dragCurve(options, 'x', speed.x)),
                y: dragDestination(p.y, dragCurve(options, 'y', speed.y)),
            };
        const snap = (axis) => {
            const points = options.snap[axis] ?? [initial[axis]];
            const projected = p[axis] + speed[axis] * 0.15;
            return points.reduce((best, n) => Math.abs(n - projected) < Math.abs(best - projected) ? n : best);
        };
        return {
            x: clamp(snap('x'), options.bounds.left, options.bounds.right),
            y: clamp(snap('y'), options.bounds.top, options.bounds.bottom),
        };
    };
    const listen = (node, type, action, passive = true, captureEvent = false) => node.addEventListener(type, action, {
        signal: abort.signal,
        passive,
        capture: captureEvent,
    });
    listen(handle, 'pointerdown', (event) => {
        if (disposed ||
            pointer !== undefined ||
            blocked() ||
            event.defaultPrevented ||
            !event.isPrimary ||
            event.button !== 0)
            return;
        fromPress = false;
        pressPath = [];
        for (const node of event.composedPath()) {
            if (node === handle)
                break;
            if (!(node instanceof view.Element))
                continue;
            if (node.matches('input, select, textarea, [contenteditable]'))
                return;
            pressPath.push(node);
            if (node.matches('button, a[href], [role="button"]')) {
                if (!options.dragFromPress ||
                    node.matches(':disabled') ||
                    node.getAttribute('aria-disabled') === 'true')
                    return;
                fromPress = true;
            }
        }
        host.validate();
        origin = host.read();
        contactOrigin = { ...origin };
        stopRelease();
        if (options.rubberband)
            for (const axis of ['x', 'y']) {
                const next = resumeDrag(origin[axis], dragCurve(options, axis, 0).bounds, Math.max(1, target[axis === 'x' ? 'clientWidth' : 'clientHeight']));
                origin[axis] = next.origin;
                resistance[axis] = next.length;
            }
        contactTime = event.timeStamp;
        start = latest = { x: event.clientX, y: event.clientY };
        ahead = { x: 0, y: 0 };
        admitted = !peer.coordinated && !fromPress;
        // A slop- or relation-gated drag samples at its later admission, not at press time.
        if (admitted)
            host.begin(contactTime, event);
        pointer = event.pointerId;
        peer.begin(pointer);
        moved = false;
        suppressUntil = 0;
        samples = [];
        capture(event);
        try {
            // Preserve the browser's native click target for a press that stays below slop.
            if (!fromPress) {
                if (peer.coordinated)
                    releaseShared = coordinatedCapture(document, pointer);
                else
                    handle.setPointerCapture(pointer);
            }
            if (admitted)
                notify('onStart');
        }
        catch (error) {
            cancel();
            throw error;
        }
    });
    listen(view, 'pointermove', (event) => {
        if (event.pointerId !== pointer)
            return;
        if (!(event.buttons & 1)) {
            cancel();
            return;
        }
        for (const sample of event.getCoalescedEvents?.() ?? [])
            capture(sample);
        capture(event);
        const predicted = options.predict ? event.getPredictedEvents?.().at(-1) : undefined;
        ahead = predicted
            ? { x: predicted.clientX - event.clientX, y: predicted.clientY - event.clientY }
            : { x: 0, y: 0 };
        aheadAt = view.performance.now();
        host.scheduler.add(task);
        if (ahead.x || ahead.y)
            host.scheduler.add(expiry);
    }, true, true);
    listen(view, 'pointerup', (event) => {
        if (event.pointerId !== pointer)
            return;
        const speed = velocity(event.timeStamp);
        capture(event);
        ahead = { x: 0, y: 0 };
        flush();
        if (pointer === undefined)
            return;
        if (!admitted) {
            cancel();
            return;
        }
        peer.finish();
        const hook = adapter.beforeRelease;
        if (hook) {
            try {
                hook(moved);
            }
            catch (error) {
                host.error(error);
            }
            if (pointer === undefined)
                return;
        }
        const p = position(), id = pointer;
        pointer = undefined;
        host.scheduler.remove(task);
        host.scheduler.remove(expiry);
        if (moved) {
            suppressUntil = view.performance.now() + 500;
            const to = destination(p, speed);
            try {
                const current = (animation = host.release(to, speed));
                settling = true;
                void current.finished.then((result) => {
                    if (animation !== current || disposed)
                        return;
                    settling = false;
                    notify(result ? 'onSettle' : 'onCancel');
                }, host.error);
                try {
                    options.onRelease?.({ ...p, velocity: speed, target: to, animation: current });
                }
                catch (error) {
                    host.error(error);
                }
            }
            finally {
                releaseCapture(id);
                samples = [];
            }
        }
        else
            host.cancel();
        releaseCapture(id);
        samples = [];
        pressPath = [];
    }, true, true);
    for (const type of ['pointercancel', 'lostpointercapture'])
        listen(view, type, (event) => {
            if (event.pointerId === pointer &&
                !(event.type === 'lostpointercapture' &&
                    (handle.hasPointerCapture(event.pointerId) ||
                        (releaseShared &&
                            document.documentElement.hasPointerCapture(event.pointerId)))))
                cancel();
        }, true, true);
    listen(view, 'blur', cancel);
    listen(view, 'resize', cancel);
    listen(document, 'visibilitychange', () => {
        if (document.hidden)
            cancel();
    });
    // Only scrolling the source's coordinate system invalidates the contact.
    // An independent destination may scroll under a stationary pointer.
    const onScroll = (event) => {
        const scroller = event.composedPath()[0];
        if (scroller === document ||
            scroller === view ||
            scroller === target ||
            (scroller instanceof view.HTMLElement && contains(scroller, target)))
            cancel();
    };
    listen(view, 'scroll', onScroll, true, true);
    let scrollRoot;
    const watchRoot = () => {
        const root = target.getRootNode();
        if (root === scrollRoot)
            return;
        scrollRoot?.removeEventListener('scroll', onScroll, true);
        scrollRoot = root;
        if (root !== document)
            root.addEventListener('scroll', onScroll, { capture: true, passive: true });
    };
    watchRoot();
    listen(handle, 'dragstart', (event) => {
        if (pointer !== undefined)
            event.preventDefault();
    }, false);
    listen(handle, 'click', (event) => {
        if (event.detail > 0 && view.performance.now() < suppressUntil) {
            event.preventDefault();
            event.stopImmediatePropagation();
            suppressUntil = 0;
        }
    }, false, true);
    const dispose = (stopAnimation = true) => {
        if (disposed)
            return;
        if (!stopAnimation)
            animation = undefined;
        cancel();
        peer.dispose();
        disposed = true;
        abort.abort();
        host.scheduler.remove(task);
        host.scheduler.remove(expiry);
        scrollRoot?.removeEventListener('scroll', onScroll, true);
        scrollRoot = undefined;
        if (stopAnimation && target.isConnected && target.ownerDocument === document)
            animation?.stop();
        if (handle.style.touchAction === touch)
            handle.style.touchAction = originalTouch;
        host.dispose();
    };
    const adapter = {
        shift: (delta) => shift(delta),
    };
    const shift = (delta) => {
        if (pointer === undefined || disposed)
            return;
        const before = position();
        origin = { x: origin.x + delta.x, y: origin.y + delta.y };
        const after = position();
        contactOrigin = {
            x: contactOrigin.x + after.x - before.x,
            y: contactOrigin.y + after.y - before.y,
        };
        samples = samples.map((sample) => ({
            ...sample,
            x: sample.x + after.x - before.x,
            y: sample.y + after.y - before.y,
        }));
        host.write(after, velocity(samples.at(-1)?.time ?? 0));
    };
    const controller = {
        handle: {
            get dragging() {
                return pointer !== undefined && admitted;
            },
            get settling() {
                return settling;
            },
            get paused() {
                return paused;
            },
            get disposed() {
                return disposed;
            },
            get position() {
                return host.read();
            },
            pause() {
                if (disposed || paused)
                    return;
                if (pointer !== undefined)
                    cancel();
                paused = true;
                animation?.pause();
            },
            play() {
                if (disposed || !paused)
                    return;
                paused = false;
                animation?.play();
            },
            get animation() {
                return animation;
            },
            update(state) {
                if (disposed)
                    throw new Error(process.env.NODE_ENV !== 'production' ? 'The drag binding is disposed.' : joltErrorCode("JF7NJWU"));
                if (!state || typeof state.disabled !== 'boolean')
                    throw new TypeError(process.env.NODE_ENV !== 'production' ? 'disabled must be boolean.' : joltErrorCode("J8O7X4J"));
                disabled = state.disabled;
                if (disabled)
                    cancel();
            },
            cancel,
            dispose: () => dispose(),
        },
        refresh: () => {
            watchRoot();
            if (!target.isConnected || target.ownerDocument !== document) {
                dispose();
                return;
            }
            if ((pointer !== undefined || settling) && blocked(false))
                cancel();
            if (pointer !== undefined && !host.owns())
                cancel();
        },
        detach: () => dispose(!!options.value),
    };
    registerGestureEndpoints(controller.handle, (kind = 'pan') => {
        if (kind !== 'pan')
            throw new TypeError(process.env.NODE_ENV !== 'production' ? 'Drag exposes a pan recognizer.' : joltErrorCode("JBESGEY"));
        return peer;
    });
    adapters.set(controller.handle, adapter);
    return controller;
}
import { errorCode as joltErrorCode } from '../core/error-code.js'
//# sourceMappingURL=drag.js.map