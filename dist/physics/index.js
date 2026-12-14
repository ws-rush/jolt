import { Application } from '@nativescript/core';
import { toView } from '../animate.js';
import { onReducedMotion, reducedMotion } from '../config.js';
import { createCircleDriver } from './native.js';
const owners = new WeakSet();
function number(value, name, min, max) {
    if (!Number.isFinite(value) || value < min || value > max)
        throw new RangeError(process.env.NODE_ENV !== 'production' ? `${name} must be finite and within ${min}–${max}.` : joltErrorCode("JA31E4P"));
    return value;
}
function vector(value, name, limit) {
    if (!value || typeof value !== 'object')
        throw new TypeError(process.env.NODE_ENV !== 'production' ? `Expected ${name} vector.` : joltErrorCode("JX03X0K"));
    return {
        x: number(value.x, `${name}.x`, -limit, limit),
        y: number(value.y, `${name}.y`, -limit, limit),
    };
}
function point(value, name, width, height, inset = 0) {
    if (!value || typeof value !== 'object')
        throw new TypeError(process.env.NODE_ENV !== 'production' ? `Expected ${name} point.` : joltErrorCode("JGZMLL9"));
    return {
        x: number(value.x, `${name}.x`, inset, width - inset),
        y: number(value.y, `${name}.y`, inset, height - inset),
    };
}
function prepareAttachment(value, width, height) {
    if (value === null)
        return null;
    if (!value || typeof value !== 'object')
        throw new TypeError(process.env.NODE_ENV !== 'production' ? 'Expected attachment options or null.' : joltErrorCode("JA2330W"));
    const anchor = point(value.anchor, 'anchor', width, height);
    const stiffness = number(value.stiffness ?? 180, 'attachment.stiffness', 1, 1000);
    const damping = number(value.damping ?? 24, 'attachment.damping', 0, 120);
    const length = number(value.length ?? 0, 'attachment.length', 0, 10000);
    let line = null;
    if (value.line !== undefined) {
        if (!value.line ||
            typeof value.line.color !== 'string' ||
            !/^#[0-9a-f]{6}$/i.test(value.line.color))
            throw new TypeError(process.env.NODE_ENV !== 'production' ? 'Attachment line color must be #RRGGBB.' : joltErrorCode("JVX6GPY"));
        line = {
            color: parseInt(value.line.color.slice(1), 16),
            width: number(value.line.width ?? 1.5, 'attachment.line.width', 0.5, 6),
        };
    }
    return { x: anchor.x, y: anchor.y, length, stiffness, damping, line };
}
function prepareSnap(value, width, height, radius) {
    if (value === undefined)
        return null;
    if (!value ||
        !Array.isArray(value.points) ||
        value.points.length < 1 ||
        value.points.length > 8)
        throw new RangeError(process.env.NODE_ENV !== 'production' ? 'Snap needs 1–8 distinct points.' : joltErrorCode("JJPZ3MB"));
    const points = Array.from(value.points, (p) => point(p, 'snap point', width, height, radius));
    if (new Set(points.map((p) => `${p.x},${p.y}`)).size !== points.length)
        throw new RangeError(process.env.NODE_ENV !== 'production' ? 'Snap points must be distinct.' : joltErrorCode("JC1P200"));
    return {
        points,
        stiffness: number(value.stiffness ?? 180, 'snap.stiffness', 1, 1000),
        damping: number(value.damping ?? 24, 'snap.damping', 0, 120),
        projection: number(value.projection ?? 0.12, 'snap.projection', 0, 0.3),
    };
}
function prepareDrag(value, width, height) {
    if (value === undefined || value === 'direct')
        return null;
    if (!value || typeof value !== 'object' || value.type !== 'spring')
        throw new TypeError(process.env.NODE_ENV !== 'production' ? 'Expected direct dragging or a spring drag configuration.' : joltErrorCode("J58ZOYE"));
    // Share the validated spring ranges and line style; the pointer supplies the anchor natively.
    const { x: _x, y: _y, ...spring } = prepareAttachment({ ...value, anchor: { x: 0, y: 0 } }, width, height);
    return spring;
}
function untransformed(view) {
    return ((view.translateX ?? 0) === 0 &&
        (view.translateY ?? 0) === 0 &&
        (view.rotate ?? 0) === 0 &&
        (view.rotateX ?? 0) === 0 &&
        (view.rotateY ?? 0) === 0 &&
        (view.scaleX ?? 1) === 1 &&
        (view.scaleY ?? 1) === 1);
}
/** Native, circle-only physics for 1–16 dedicated views. Create after layout. */
export function physicsWorld(target, bodies, options = {}) {
    let host = toView(target);
    if (!Array.isArray(bodies) || bodies.length < 1 || bodies.length > 16)
        throw new RangeError(process.env.NODE_ENV !== 'production' ? 'Physics needs 1–16 circles.' : joltErrorCode("J02JYBB"));
    if (!options || typeof options !== 'object')
        throw new TypeError(process.env.NODE_ENV !== 'production' ? 'Expected physics options.' : joltErrorCode("JM312TC"));
    if (options.scope?.disposed || options.scope?.suspended)
        throw new Error(process.env.NODE_ENV !== 'production' ? 'Physics scope must be active.' : joltErrorCode("J8Z1M2O"));
    const policy = options.reducedMotion ?? 'pause';
    if (policy !== 'pause' && policy !== 'continue')
        throw new TypeError(process.env.NODE_ENV !== 'production' ? 'Invalid physics reduced-motion policy.' : joltErrorCode("JYA6D5O"));
    const gravity = vector(options.gravity ?? { x: 0, y: 750 }, 'gravity', 2000);
    const restitution = number(options.restitution ?? 0.65, 'restitution', 0, 1);
    const damping = number(options.damping ?? 0.5, 'damping', 0, 20);
    const { width, height } = host.getActualSize();
    number(width, 'Container width', 1, 10000);
    number(height, 'Container height', 1, 10000);
    for (let parent = host; parent; parent = parent.parent)
        if (!untransformed(parent))
            throw new Error(process.env.NODE_ENV !== 'production' ? 'Physics requires an untransformed container and ancestors.' : joltErrorCode("J16YJ71"));
    const ids = [], unique = new Set();
    let views = [];
    const config = Array.from(bodies, (body) => {
        if (!body || typeof body.id !== 'string' || !body.id.trim() || ids.includes(body.id))
            throw new TypeError(process.env.NODE_ENV !== 'production' ? 'Each circle needs a unique, nonempty id.' : joltErrorCode("JGC2BGW"));
        ids.push(body.id);
        const view = toView(body.view);
        if (view.parent !== host || unique.has(view) || !untransformed(view))
            throw new Error(process.env.NODE_ENV !== 'production' ? 'Use distinct, untransformed direct children for physics circles.' : joltErrorCode("JEF5ARN"));
        if (owners.has(view) || owners.has(host))
            throw new Error(process.env.NODE_ENV !== 'production' ? 'Physics view already has an owner.' : joltErrorCode("J7G9VDX"));
        if (!view.isLoaded || !view.nativeViewProtected)
            throw new Error(process.env.NODE_ENV !== 'production' ? 'Create physics after native layout.' : joltErrorCode("J69EZ0P"));
        if (!view.isEnabled || view.isUserInteractionEnabled === false)
            throw new Error(process.env.NODE_ENV !== 'production' ? 'Physics circles must accept touch input.' : joltErrorCode("JU9E83J"));
        // Physics owns native input. A tap/drag/etc listener would compete with the native recognizer.
        for (const gesture of [1, 2, 4, 8, 16, 32, 64, 128])
            if (view.getGestureObservers?.(gesture)?.length)
                throw new Error(process.env.NODE_ENV !== 'production' ? 'Physics circles require exclusive native touch input.' : joltErrorCode("JSQUS4M"));
        const radius = number(body.radius, 'radius', 12, 256), mass = number(body.mass ?? 1, 'mass', 0.1, 100);
        const size = view.getActualSize();
        if (Math.abs(size.width - radius * 2) > 1 || Math.abs(size.height - radius * 2) > 1)
            throw new Error(process.env.NODE_ENV !== 'production' ? 'Circle views must be square and sized to twice their radius.' : joltErrorCode("JJVCBEJ"));
        const x = number(body.x, 'x', radius, width - radius), y = number(body.y, 'y', radius, height - radius);
        const velocity = vector(body.velocity ?? { x: 0, y: 0 }, 'velocity', 1200);
        if (Math.hypot(velocity.x, velocity.y) > 1200)
            throw new RangeError(process.env.NODE_ENV !== 'production' ? 'Circle speed cannot exceed 1200 DIPs/s.' : joltErrorCode("J3W5ES0"));
        views.push(view);
        unique.add(view);
        return {
            x,
            y,
            radius,
            mass,
            vx: velocity.x,
            vy: velocity.y,
            attachment: prepareAttachment(body.attachment ?? null, width, height),
            snap: prepareSnap(body.snap, width, height, radius),
            drag: prepareDrag(body.drag, width, height),
        };
    });
    if (!host.isLoaded || !host.nativeViewProtected)
        throw new Error(process.env.NODE_ENV !== 'production' ? 'Create physics after native layout.' : joltErrorCode("J69EZ0P"));
    if (config.reduce((area, b) => area + Math.PI * b.radius ** 2, 0) >
        width * height * 0.4)
        throw new RangeError(process.env.NODE_ENV !== 'production' ? 'Circles may occupy at most 40% of the container area.' : joltErrorCode("JKAB5LD"));
    config.forEach((a, i) => config.slice(i + 1).forEach((b) => {
        if (Math.hypot(a.x - b.x, a.y - b.y) < a.radius + b.radius)
            throw new RangeError(process.env.NODE_ENV !== 'production' ? 'Initial circles must not overlap.' : joltErrorCode("J12AMMP"));
    }));
    const springs = new Map();
    const prepareSpring = (id, spring) => {
        if (typeof id !== 'string' || !id.trim())
            throw new TypeError(process.env.NODE_ENV !== 'production' ? 'A body spring needs a nonempty id.' : joltErrorCode("JTIMSNS"));
        if (spring === null)
            return null;
        if (!spring || typeof spring !== 'object')
            throw new TypeError(process.env.NODE_ENV !== 'production' ? 'Expected body spring options or null.' : joltErrorCode("JOQ8GHQ"));
        const a = ids.indexOf(spring.from), b = ids.indexOf(spring.to);
        if (a < 0 || b < 0 || a === b)
            throw new RangeError(process.env.NODE_ENV !== 'production' ? 'A body spring needs two distinct body IDs in this world.' : joltErrorCode("JKDCMKD"));
        if (config[a].snap || config[b].snap)
            throw new TypeError(process.env.NODE_ENV !== 'production' ? 'Body springs cannot connect snap-controlled bodies.' : joltErrorCode("JBTBGC3"));
        const prepared = prepareAttachment({ ...spring, anchor: { x: 0, y: 0 } }, width, height);
        number(spring.length, 'body spring length', 0, 10000);
        const peers = [...springs].filter(([key]) => key !== id).map(([, item]) => item.value);
        if (peers.some((v) => (v.a === a && v.b === b) || (v.a === b && v.b === a)))
            throw new RangeError(process.env.NODE_ENV !== 'production' ? 'Only one spring per body pair is supported.' : joltErrorCode("J1A9BIB"));
        for (const endpoint of [a, b])
            if (peers.filter((v) => v.a === endpoint || v.b === endpoint).length >= 4)
                throw new RangeError(process.env.NODE_ENV !== 'production' ? 'A body supports at most four spring connections.' : joltErrorCode("J5PGI62"));
        let slot = springs.get(id)?.slot;
        if (slot === undefined) {
            slot = Array.from({ length: 32 }, (_, i) => i).find((i) => ![...springs.values()].some((v) => v.slot === i));
            if (slot === undefined)
                throw new RangeError(process.env.NODE_ENV !== 'production' ? 'A world supports at most 32 body springs.' : joltErrorCode("JKCVNR1"));
        }
        const { x: _x, y: _y, ...params } = prepared;
        return { slot, value: { a, b, ...params } };
    };
    if (options.springs !== undefined && !Array.isArray(options.springs))
        throw new TypeError(process.env.NODE_ENV !== 'production' ? 'Body springs must be an array.' : joltErrorCode("JH881W9"));
    for (const spring of options.springs ?? []) {
        if (!spring || springs.has(spring.id))
            throw new TypeError(process.env.NODE_ENV !== 'production' ? 'Each body spring needs a unique id.' : joltErrorCode("JQBFIG3"));
        const prepared = prepareSpring(spring.id, spring);
        springs.set(spring.id, prepared);
    }
    let native, ended = false, held = false, background = false;
    let worldRef;
    const originalNative = new Map([host, ...views].map((v) => [v, v.nativeViewProtected]));
    const releases = [], unloaded = new Set();
    const update = () => {
        if (ended || !host || !native)
            return;
        // A linked world's membership is fixed. Removing an endpoint disposes its
        // recognizers, guides and connections together; ordinary unload can resume.
        if (springs.size && views.some((v) => v.parent !== host)) {
            worldRef?.dispose();
            return;
        }
        if ([host, ...views].some((v) => v.nativeViewProtected && v.nativeViewProtected !== originalNative.get(v))) {
            // A rebuilt native hierarchy needs fresh recognizers and original-state captures.
            worldRef?.dispose();
            return;
        }
        native.resize(host.getActualSize().width, host.getActualSize().height);
        native.enabled(!held &&
            !background &&
            !unloaded.size &&
            (policy === 'continue' || !reducedMotion()) &&
            views.every((v) => v.parent === host && v.isLoaded && !!v.nativeViewProtected));
    };
    const suspend = () => {
        background = true;
        update();
    }, resume = () => {
        background = false;
        update();
    };
    const cleanup = () => {
        releases.splice(0).forEach((fn) => fn());
        views.forEach((v) => owners.delete(v));
        if (host)
            owners.delete(host);
        views = [];
        host = undefined;
        unloaded.clear();
        originalNative.clear();
    };
    try {
        native = createCircleDriver(host, views, {
            width,
            height,
            gravity,
            restitution,
            damping,
            bodies: config,
        });
        for (const { slot, value } of springs.values()) {
            if (!native.spring)
                throw new Error(process.env.NODE_ENV !== 'production' ? 'Rebuild the native app to use body springs.' : joltErrorCode("J432BBL"));
            native.spring(slot, value);
        }
        ;
        [host, ...views].forEach((v) => {
            owners.add(v);
            const loaded = () => {
                unloaded.delete(v);
                update();
            }, unload = () => {
                unloaded.add(v);
                update();
                // Core emits unloaded before clearing parent. Check the completed tree
                // at the end of this turn, without adding a frame observer or timer.
                if (springs.size)
                    void Promise.resolve().then(update);
            };
            v.on('loaded', loaded);
            v.on('unloaded', unload);
            v.on('layoutChanged', update);
            releases.push(() => {
                v.off('loaded', loaded);
                v.off('unloaded', unload);
                v.off('layoutChanged', update);
            });
        });
        Application.on(Application.suspendEvent, suspend);
        Application.on(Application.resumeEvent, resume);
        releases.push(() => {
            Application.off(Application.suspendEvent, suspend);
            Application.off(Application.resumeEvent, resume);
        }, onReducedMotion(update));
        const world = {
            get disposed() {
                return ended;
            },
            get paused() {
                return held;
            },
            pause() {
                if (!ended) {
                    held = true;
                    update();
                }
            },
            play() {
                if (!ended) {
                    held = false;
                    update();
                }
            },
            reset() {
                if (!ended)
                    native.reset();
            },
            impulse(id, impulse) {
                const index = ids.indexOf(id);
                if (index < 0)
                    throw new RangeError(process.env.NODE_ENV !== 'production' ? `Unknown circle: ${id}` : joltErrorCode("JB9BWV9"));
                const v = vector(impulse, 'impulse', 120000);
                if (!ended)
                    native.impulse(index, v.x, v.y);
            },
            attach(id, attachment) {
                const index = ids.indexOf(id);
                if (index < 0)
                    throw new RangeError(process.env.NODE_ENV !== 'production' ? `Unknown circle: ${id}` : joltErrorCode("JB9BWV9"));
                if (ended)
                    return;
                const size = host.getActualSize();
                number(size.width, 'Container width', 1, 10000);
                number(size.height, 'Container height', 1, 10000);
                if (config.some((b) => 2 * b.radius > Math.min(size.width, size.height)) ||
                    config.reduce((a, b) => a + Math.PI * b.radius ** 2, 0) >
                        size.width * size.height * 0.4)
                    throw new RangeError(process.env.NODE_ENV !== 'production' ? 'Resize the container to fit its circles before updating an attachment.' : joltErrorCode("JDWR9DT"));
                const prepared = prepareAttachment(attachment, size.width, size.height);
                update();
                if (!ended)
                    native.attach(index, prepared);
            },
            spring(id, spring) {
                const prepared = prepareSpring(id, spring);
                if (ended)
                    return;
                if (!native.spring)
                    throw new Error(process.env.NODE_ENV !== 'production' ? 'Rebuild the native app to use body springs.' : joltErrorCode("J432BBL"));
                const old = springs.get(id);
                if (prepared) {
                    native.spring(prepared.slot, prepared.value);
                    springs.set(id, prepared);
                }
                else if (old) {
                    native.spring(old.slot, null);
                    springs.delete(id);
                }
            },
            snapTo(id, index) {
                const body = ids.indexOf(id);
                if (body < 0)
                    throw new RangeError(process.env.NODE_ENV !== 'production' ? `Unknown circle: ${id}` : joltErrorCode("JB9BWV9"));
                const count = config[body].snap?.points.length ?? 0;
                if (!Number.isInteger(index) || index < 0 || index >= count)
                    throw new RangeError(process.env.NODE_ENV !== 'production' ? 'Unknown snap point.' : joltErrorCode("JVEDJIX"));
                if (!ended)
                    native.snapTo(body, index);
            },
            snapshot() {
                const result = native.snapshot();
                return {
                    ...result,
                    bodies: result.bodies.map((b, i) => ({ ...b, id: ids[i] })),
                    springs: ended
                        ? []
                        : [...springs].map(([id, { value }]) => ({
                            id,
                            from: ids[value.a],
                            to: ids[value.b],
                            length: value.length,
                            stiffness: value.stiffness,
                            damping: value.damping,
                        })),
                };
            },
            dispose() {
                if (ended)
                    return;
                ended = true;
                try {
                    native.dispose();
                }
                finally {
                    cleanup();
                }
            },
        };
        worldRef = world;
        options.scope?.add(world);
        update();
        return world;
    }
    catch (error) {
        ended = true;
        try {
            native?.dispose();
        }
        finally {
            cleanup();
        }
        throw error;
    }
}
import { errorCode as joltErrorCode } from '../core/error-code.js'
//# sourceMappingURL=index.js.map