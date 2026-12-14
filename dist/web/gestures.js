import { angleDelta, contactGeometry, constrain } from '../core/gesture-math.js';
import { finite } from './value.js';
import { assertDragSpace } from './geometry.js';
import { cleanupResources, gesturePointers, inputBlocked, inputChild, inputEvents, ownStyle, releasePointer, } from './interaction.js';
import { createGestureScroll } from './gesture-scroll.js';
import { GestureArbiter, registerGestureEndpoints } from '../core/gesture-relations.js';
import { coordinateTouch, coordinatedCapture } from './gesture-coordination.js';
const keys = ['x', 'y', 'scale', 'rotate'];
function readBounds(input = {}) {
    for (const [key, value] of Object.entries(input)) {
        if (!['left', 'right', 'top', 'bottom'].includes(key))
            throw new TypeError(process.env.NODE_ENV !== 'production' ? 'Unknown gesture bound.' : joltErrorCode("JQJGGA0"));
        finite(value, key);
    }
    const result = {
        left: input.left ?? -1e9,
        right: input.right ?? 1e9,
        top: input.top ?? -1e9,
        bottom: input.bottom ?? 1e9,
    };
    if (result.left > result.right || result.top > result.bottom)
        throw new RangeError(process.env.NODE_ENV !== 'production' ? 'Gesture bounds must be ordered.' : joltErrorCode("J6EL37K"));
    return result;
}
const panPolicies = new WeakMap();
/** A photo at minimum zoom can fail its pan while retaining pinch recognition. */
export function setGesturePanPolicy(controller, accepts) {
    panPolicies.set(controller, accepts);
}
export function createGestures(target, options, host) {
    if (!options || typeof options !== 'object')
        throw new TypeError(process.env.NODE_ENV !== 'production' ? 'Expected gesture options.' : joltErrorCode("J3C8KZE"));
    const callbacks = [
        'onContactStart',
        'onContactEnd',
        'onStart',
        'onMove',
        'onEnd',
        'onCancel',
        'onTap',
        'onDoubleTap',
        'onSettled',
    ];
    for (const key of Object.keys(options))
        if (!['pan', 'pinch', 'rotate', 'initial', 'spring', 'scroll', ...callbacks].includes(key))
            throw new TypeError(process.env.NODE_ENV !== 'production' ? `Unknown gesture option: ${key}.` : joltErrorCode("JDE50SX"));
    for (const key of callbacks)
        if (options[key] !== undefined && typeof options[key] !== 'function')
            throw new TypeError(process.env.NODE_ENV !== 'production' ? `${key} must be a function.` : joltErrorCode("JUHZ9XU"));
    for (const key of ['pan', 'pinch'])
        if (options[key] !== undefined &&
            typeof options[key] !== 'boolean' &&
            (!options[key] || typeof options[key] !== 'object'))
            throw new TypeError(process.env.NODE_ENV !== 'production' ? `Invalid ${key} options.` : joltErrorCode("JBKQ1KI"));
    const pan = typeof options.pan === 'object' ? options.pan : {}, pinch = typeof options.pinch === 'object' ? options.pinch : {};
    const axis = pan.axis ?? 'both', threshold = pan.threshold ?? 8, failOffset = pan.failOffset ?? 12;
    const min = pinch.min ?? 0.25, max = pinch.max ?? 4;
    if (!['x', 'y', 'both'].includes(axis) ||
        ![threshold, failOffset, min, max].every((v) => Number.isFinite(v) && v > 0) ||
        min > max)
        throw new RangeError(process.env.NODE_ENV !== 'production' ? 'Invalid gesture thresholds, axis or scale bounds.' : joltErrorCode("JSX08O2"));
    let bounds = readBounds(typeof pan.bounds === 'function'
        ? pan.bounds({ x: 0, y: 0, scale: 1, rotate: 0, ...options.initial })
        : pan.bounds);
    const initial = { x: 0, y: 0, scale: 1, rotate: 0, ...options.initial };
    for (const key of keys)
        finite(initial[key], key);
    if (initial.x < bounds.left ||
        initial.x > bounds.right ||
        initial.y < bounds.top ||
        initial.y > bounds.bottom ||
        initial.scale < min ||
        initial.scale > max)
        throw new RangeError(process.env.NODE_ENV !== 'production' ? 'Initial gesture position must be within bounds.' : joltErrorCode("J9AS3ZL"));
    assertDragSpace(target, true, true);
    if (options.scroll &&
        (!options.pan ||
            axis === 'both' ||
            (options.scroll.axis ?? 'y') !== axis ||
            options.pinch ||
            options.rotate ||
            typeof pan.bounds === 'function' ||
            (axis === 'y'
                ? pan.bounds?.top === undefined || pan.bounds.bottom === undefined
                : pan.bounds?.left === undefined || pan.bounds.right === undefined)))
        throw new TypeError(process.env.NODE_ENV !== 'production' ? 'Scroll coordination needs a bounded single-axis pan without pinch or rotation.' : joltErrorCode("J07834E"));
    const scroll = options.scroll
        ? createGestureScroll(target, options.scroll, host)
        : undefined;
    const values = {
        x: host.motionValue(initial.x),
        y: host.motionValue(initial.y),
        scale: host.motionValue(initial.scale),
        rotate: host.motionValue(initial.rotate),
    };
    const outputs = Object.fromEntries(keys.map((key) => [key, values[key].to([0, 1], [0, 1], { clamp: false })]));
    const events = inputEvents(target), document = target.ownerDocument;
    const touch = options.pinch || options.rotate || axis === 'both'
        ? 'none'
        : axis === 'x'
            ? 'pan-y'
            : 'pan-x';
    const kinds = gesturePointers.get(options);
    const restoreTouch = kinds && !kinds.includes('touch') ? () => { } : ownStyle(target, 'touch-action', touch);
    const restoreSelect = ownStyle(target, 'user-select', 'none');
    const pointers = new Map();
    const captures = new Map();
    const peers = {
        pan: new GestureArbiter(() => cancel(), () => coordinateTouch(target)),
        pinch: new GestureArbiter(() => cancel(), () => coordinateTouch(target)),
        rotate: new GestureArbiter(() => cancel(), () => coordinateTouch(target)),
        tap: new GestureArbiter(() => cancel(), () => coordinateTouch(target)),
    };
    const destinations = new Map();
    const animations = new Map();
    let disposed = false, paused = false, active = false, hadMultiple = false, rejected = false, suppressUntil = 0;
    let base = initial, origin = contactGeometry([]), previous = origin, geometry = origin, rotation = 0;
    let center = { x: 0, y: 0 }, speed = { x: 0, y: 0 }, samples = [];
    let tapped, cancelTap, downAt = 0;
    const position = () => ({
        x: values.x.get(),
        y: values.y.get(),
        scale: values.scale.get(),
        rotate: values.rotate.get(),
    });
    const event = () => ({
        ...position(),
        velocityX: speed.x,
        velocityY: speed.y,
        clientX: geometry.x,
        clientY: geometry.y,
        contacts: pointers.size,
    });
    const notify = (name, data = event()) => {
        try {
            options[name]?.(data);
        }
        catch (error) {
            host.error(error);
        }
    };
    const stop = () => {
        for (const animation of animations.values())
            animation.stop();
        animations.clear();
        destinations.clear();
        scroll?.stop();
    };
    const write = (next) => {
        for (const key of keys)
            if (next[key] !== undefined)
                values[key].set(next[key]);
    };
    const clearTap = () => {
        cancelTap?.();
        cancelTap = undefined;
        tapped = undefined;
    };
    const allowed = () => !paused && !disposed && !inputBlocked(target, document);
    const refresh = () => {
        if (!target.isConnected || target.ownerDocument !== document) {
            handle.dispose();
            return;
        }
        if (inputBlocked(target, document))
            handle.cancel();
    };
    const velocity = (time) => {
        const first = samples[0], last = samples.at(-1);
        if (!first || !last || time - last.time > 80 || last.time - first.time < 8)
            return { x: 0, y: 0 };
        const seconds = (last.time - first.time) / 1000;
        return {
            x: constrain((last.x - first.x) / seconds, -5000, 5000),
            y: constrain((last.y - first.y) / seconds, -5000, 5000),
        };
    };
    const sample = (time) => {
        const p = position(), last = samples.at(-1);
        if (last && time < last.time)
            return;
        if (last?.time === time)
            samples.pop();
        samples.push({ x: scroll ? geometry.x : p.x, y: scroll ? geometry.y : p.y, time });
        while (samples.length > 2 && samples[1].time < time - 80)
            samples.shift();
        speed = velocity(time);
    };
    const rebase = () => {
        base = position();
        origin = previous = geometry = contactGeometry([...pointers.values()]);
        rotation = 0;
        const rect = target.getBoundingClientRect();
        center = { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 };
        samples = [];
        speed = { x: 0, y: 0 };
    };
    const flush = () => {
        if (!pointers.size || rejected)
            return;
        if (!allowed()) {
            cancel();
            return;
        }
        try {
            assertDragSpace(target, true, true);
        }
        catch (error) {
            cancel();
            host.error(error);
            return;
        }
        geometry = contactGeometry([...pointers.values()]);
        const dx = geometry.x - origin.x, dy = geometry.y - origin.y;
        if (!active) {
            if (pointers.size === 1 &&
                axis !== 'both' &&
                Math.abs(axis === 'x' ? dy : dx) > failOffset &&
                Math.abs(axis === 'x' ? dx : dy) < threshold) {
                rejected = true;
                clearTap();
                peers.pan.fail();
                return;
            }
            if ((pointers.size > 1 && (options.pinch || options.rotate)) ||
                (options.pan &&
                    Math.hypot(axis === 'y' ? 0 : dx, axis === 'x' ? 0 : dy) >= threshold)) {
                const peer = pointers.size > 1 && options.pinch
                    ? peers.pinch
                    : pointers.size > 1 && options.rotate
                        ? peers.rotate
                        : peers.pan;
                if (peer === peers.pan && panPolicies.get(handle)?.() === false) {
                    peers.pan.fail();
                    return;
                }
                if (!peer.request(() => {
                    if (!allowed() || !pointers.size)
                        return;
                    active = true;
                    clearTap();
                    notify('onStart');
                    host.scheduler.add(task);
                }))
                    return;
                if (!allowed() || !pointers.size)
                    return;
            }
            else
                return;
        }
        if (pointers.size > 1) {
            for (const peer of [
                ...(options.pinch ? [peers.pinch] : []),
                ...(options.rotate ? [peers.rotate] : []),
            ])
                if (!peer.request(() => { }))
                    return;
        }
        rotation += angleDelta(geometry.angle, previous.angle);
        const scale = options.pinch && pointers.size > 1 && origin.distance > 0.001
            ? constrain((base.scale * geometry.distance) / origin.distance, min, max)
            : base.scale;
        const rotate = options.rotate && pointers.size > 1 ? base.rotate + rotation : base.rotate;
        let x = base.x, y = base.y;
        if (options.pan) {
            const ratio = scale / base.scale, angle = ((rotate - base.rotate) * Math.PI) / 180;
            const px = origin.x - center.x - base.x, py = origin.y - center.y - base.y;
            if (axis !== 'y')
                x = geometry.x - center.x - ratio * (px * Math.cos(angle) - py * Math.sin(angle));
            if (axis !== 'x')
                y = geometry.y - center.y - ratio * (px * Math.sin(angle) + py * Math.cos(angle));
        }
        if (scroll) {
            const axis = scroll.axis, delta = geometry[axis] - previous[axis];
            const next = scroll.consume(delta, values[axis].get(), axis === 'x' ? [bounds.left, bounds.right] : [bounds.top, bounds.bottom]);
            if (axis === 'x')
                x = next.panel;
            else
                y = next.panel;
        }
        if (typeof pan.bounds === 'function')
            bounds = readBounds(pan.bounds({ x, y, scale, rotate }));
        write({
            x: constrain(x, bounds.left, bounds.right),
            y: constrain(y, bounds.top, bounds.bottom),
            scale,
            rotate,
        });
        previous = geometry;
        notify('onMove');
    };
    const task = { update: () => flush() };
    const cancel = () => {
        const contact = pointers.size > 0, wasActive = active;
        const ids = [...pointers.keys()];
        pointers.clear();
        active = false;
        rejected = false;
        host.scheduler.remove(task);
        stop();
        clearTap();
        for (const id of ids) {
            if (captures.has(id)) {
                captures.get(id)();
                captures.delete(id);
            }
            else
                releasePointer(target, id);
        }
        for (const peer of Object.values(peers))
            peer.fail();
        if (wasActive)
            notify('onCancel');
        if (contact)
            notify('onContactEnd');
        samples = [];
        speed = { x: 0, y: 0 };
    };
    events.on(target, 'pointerdown', (e) => {
        if (!allowed() ||
            e.defaultPrevented ||
            e.button !== 0 ||
            (kinds && !kinds.includes(e.pointerType)) ||
            inputChild(e, target) ||
            pointers.has(e.pointerId))
            return;
        if (pointers.size >= 2)
            return;
        assertDragSpace(target, true, true);
        if (!pointers.size) {
            stop();
            active = false;
            rejected = false;
            hadMultiple = false;
            downAt = e.timeStamp;
            suppressUntil = 0;
            for (const peer of Object.values(peers))
                peer.begin(e.pointerId);
        }
        else {
            flush();
            hadMultiple = true;
            clearTap();
        }
        pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
        rebase();
        sample(e.timeStamp);
        try {
            if (Object.values(peers).some((peer) => peer.coordinated))
                captures.set(e.pointerId, coordinatedCapture(document, e.pointerId));
            else
                target.setPointerCapture(e.pointerId);
        }
        catch (error) {
            cancel();
            host.error(error);
            return;
        }
        if (pointers.size === 1) {
            scroll?.begin(e);
            // Mouse selection can auto-scroll a WebKit viewport against a held pan.
            if (scroll && e.pointerType === 'mouse' && e.cancelable)
                e.preventDefault();
            notify('onContactStart');
        }
    }, false);
    events.on(events.view, 'pointermove', (e) => {
        if (!pointers.has(e.pointerId))
            return;
        if (e.pointerType === 'mouse' && !(e.buttons & 1)) {
            cancel();
            return;
        }
        for (const point of [...(e.getCoalescedEvents?.() ?? []), e]) {
            pointers.set(e.pointerId, { x: point.clientX, y: point.clientY });
            // Sample input deltas without adding a second render scheduler.
            geometry = contactGeometry([...pointers.values()]);
        }
        host.scheduler.add(task);
    }, true, true);
    events.on(events.view, 'pointerup', (e) => {
        if (!pointers.has(e.pointerId))
            return;
        pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
        flush();
        if (!pointers.has(e.pointerId))
            return;
        speed = velocity(e.timeStamp);
        pointers.delete(e.pointerId);
        if (captures.has(e.pointerId)) {
            captures.get(e.pointerId)();
            captures.delete(e.pointerId);
        }
        else
            releasePointer(target, e.pointerId);
        if (pointers.size) {
            rebase();
            return;
        }
        host.scheduler.remove(task);
        const wasActive = active;
        active = false;
        for (const peer of [peers.pan, peers.pinch, peers.rotate])
            peer.finish();
        if (wasActive) {
            peers.tap.fail();
            suppressUntil = events.view.performance.now() + 500;
            if (scroll) {
                const axis = scroll.axis;
                scroll.release(speed[axis], () => values[axis].get(), () => axis === 'x' ? [bounds.left, bounds.right] : [bounds.top, bounds.bottom], (next) => values[axis].set(next));
            }
            notify('onEnd');
        }
        else if (!hadMultiple && !rejected && e.timeStamp - downAt < 400) {
            const data = event(), now = host.scheduler.now();
            peers.tap.request(() => {
                if (options.onDoubleTap) {
                    if (tapped &&
                        now - tapped.time < 300 &&
                        Math.hypot(data.clientX - tapped.event.clientX, data.clientY - tapped.event.clientY) < 24) {
                        clearTap();
                        notify('onDoubleTap', data);
                    }
                    else {
                        if (tapped)
                            notify('onTap', tapped.event);
                        clearTap();
                        tapped = { event: data, time: now };
                        cancelTap = host.after(300, () => {
                            const pending = tapped;
                            clearTap();
                            if (pending && allowed())
                                notify('onTap', pending.event);
                        });
                    }
                }
                else
                    notify('onTap', data);
                peers.tap.finish();
            });
        }
        else
            peers.tap.fail();
        notify('onContactEnd');
        samples = [];
    }, true, true);
    // Record the actual input timestamp after each frame's position update.
    let latestTime = 0;
    events.on(events.view, 'pointermove', (e) => {
        if (pointers.has(e.pointerId))
            latestTime = e.timeStamp;
    }, true, true);
    task.update = () => {
        flush();
        if (pointers.size)
            sample(latestTime);
    };
    for (const type of ['pointercancel', 'lostpointercapture'])
        events.on(events.view, type, (e) => {
            if (pointers.has(e.pointerId) &&
                !(e.type === 'lostpointercapture' &&
                    captures.has(e.pointerId) &&
                    document.documentElement.hasPointerCapture(e.pointerId)))
                cancel();
        }, true, true);
    events.on(events.view, 'blur', cancel);
    events.on(events.view, 'resize', cancel);
    events.on(document, 'visibilitychange', () => {
        if (document.hidden)
            cancel();
    });
    events.on(target, 'dragstart', (e) => e.preventDefault(), false);
    events.on(target, 'click', (e) => {
        if (e.detail > 0 && events.view.performance.now() < suppressUntil) {
            e.preventDefault();
            e.stopImmediatePropagation();
        }
    }, false, true);
    const validatePosition = (input) => {
        if (!input || typeof input !== 'object')
            throw new TypeError(process.env.NODE_ENV !== 'production' ? 'Expected a gesture position.' : joltErrorCode("J2JQE5A"));
        for (const [key, value] of Object.entries(input)) {
            if (!keys.includes(key))
                throw new TypeError(process.env.NODE_ENV !== 'production' ? 'Unknown gesture channel.' : joltErrorCode("JUJOCH1"));
            finite(value, key);
        }
        const next = { ...position(), ...input };
        if (next.x < bounds.left ||
            next.x > bounds.right ||
            next.y < bounds.top ||
            next.y > bounds.bottom ||
            next.scale < min ||
            next.scale > max)
            throw new RangeError(process.env.NODE_ENV !== 'production' ? 'Gesture position must be inside bounds.' : joltErrorCode("J9DPA9I"));
        return next;
    };
    const handle = {
        ...outputs,
        get position() {
            return position();
        },
        get active() {
            return active;
        },
        get contacts() {
            return pointers.size;
        },
        get paused() {
            return paused;
        },
        get disposed() {
            return disposed;
        },
        settleTo(input) {
            if (disposed)
                return;
            const next = validatePosition(input), velocity = { ...speed };
            cancel();
            if (host.reduced()) {
                write(next);
                notify('onSettled');
                return;
            }
            for (const key of keys)
                if (input[key] !== undefined) {
                    const animation = host.animate(values[key], next[key], {
                        type: 'spring',
                        ...options.spring,
                        velocity: key === 'x' ? velocity.x : key === 'y' ? velocity.y : 0,
                    });
                    destinations.set(key, next[key]);
                    animations.set(key, animation);
                    if (paused)
                        animation.pause();
                    void animation.finished.then(() => {
                        if (animations.get(key) === animation) {
                            animations.delete(key);
                            destinations.delete(key);
                            if (!animations.size && !disposed)
                                notify('onSettled');
                        }
                    });
                }
        },
        jumpTo(input) {
            if (disposed)
                return;
            const next = validatePosition(input);
            stop();
            write(next);
            if (pointers.size)
                rebase();
        },
        updateBounds(input) {
            if (disposed)
                return;
            bounds = readBounds(input);
            const p = position();
            write({
                x: constrain(p.x, bounds.left, bounds.right),
                y: constrain(p.y, bounds.top, bounds.bottom),
            });
            if (pointers.size)
                rebase();
        },
        cancel,
        pause() {
            if (disposed || paused)
                return;
            if (pointers.size)
                cancel();
            clearTap();
            scroll?.stop();
            paused = true;
            for (const animation of animations.values())
                animation.pause();
        },
        play() {
            if (disposed || !paused)
                return;
            paused = false;
            for (const animation of animations.values())
                animation.play();
        },
        dispose() {
            if (disposed)
                return;
            disposed = true;
            cleanupResources([
                cancel,
                () => events.dispose(),
                restoreTouch,
                restoreSelect,
                unregister,
                removePreference,
                unregisterPeers,
                ...Object.values(peers).map((peer) => () => peer.dispose()),
                ...Object.values(outputs).map((value) => () => value.dispose()),
                ...Object.values(values).map((value) => () => value.dispose()),
            ]);
        },
    };
    const removePreference = host.onReduced(() => {
        if (!host.reduced() || disposed)
            return;
        const next = Object.fromEntries(destinations);
        stop();
        write(next);
        if (Object.keys(next).length)
            notify('onSettled');
    });
    const unregister = host.register(target, handle, refresh);
    const unregisterPeers = registerGestureEndpoints(handle, (kind = 'pan') => {
        if (kind === 'longPress' ||
            (kind === 'pan' && !options.pan) ||
            (kind === 'pinch' && !options.pinch) ||
            (kind === 'rotate' && !options.rotate) ||
            (kind === 'tap' && !options.onTap && !options.onDoubleTap))
            throw new TypeError(process.env.NODE_ENV !== 'production' ? `This controller does not enable ${kind}.` : joltErrorCode("JJZELE8"));
        return peers[kind];
    });
    return handle;
}
import { errorCode as joltErrorCode } from '../core/error-code.js'
//# sourceMappingURL=gestures.js.map