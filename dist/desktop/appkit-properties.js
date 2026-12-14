import { propertyLimits } from '../core/property-limits.js';
import { interpolatePose, coordinate, validateCoordinate, shortestAngle, } from '../core/scene-geometry.js';
import { colorMixer } from '../core/color.js';
import { parameter } from './appkit-layout.js';
import { nativeColor, packed } from './appkit-layer.js';
const internals = new WeakMap();
const names = new Set();
const owners = new WeakMap();
export function registerNativeProperty(definition) {
    if (!/^[\w.-]+\/[\w.-]+$/.test(definition.name) || names.has(definition.name))
        throw new TypeError(process.env.NODE_ENV !== 'production' ? 'Expected a unique namespaced native property.' : joltErrorCode("JVRBGHO"));
    if (!definition.units.length ||
        definition.units.length > propertyLimits.components ||
        !definition.units.every((u) => typeof u === 'string' && u.length))
        throw new TypeError(process.env.NODE_ENV !== 'production' ? 'Describe each component in units.' : joltErrorCode("JATGL70"));
    if (![definition.encode, definition.decode, definition.create].every((f) => typeof f === 'function'))
        throw new TypeError(process.env.NODE_ENV !== 'production' ? 'Expected an encoder, decoder and native sink.' : joltErrorCode("JDUUL8B"));
    names.add(definition.name);
    return (target, view = target) => {
        const sink = definition.create(target);
        if (typeof sink?.read !== 'function' || typeof sink?.write !== 'function')
            throw new TypeError(process.env.NODE_ENV !== 'production' ? 'Expected a readable, writable native sink.' : joltErrorCode("JBNAZWI"));
        let disposed = false, active;
        let slots = owners.get(target);
        if (!slots)
            owners.set(target, (slots = new Map()));
        const alive = () => {
            if (disposed)
                throw new Error(process.env.NODE_ENV !== 'production' ? 'The native property was disposed.' : joltErrorCode("JEWB6NI"));
        };
        function vector(v) {
            definition.validate?.(v);
            const nums = Array.from(definition.encode(v));
            if (nums.length !== definition.units.length || !nums.every(Number.isFinite))
                throw new RangeError(process.env.NODE_ENV !== 'production' ? 'Invalid native property vector.' : joltErrorCode("JY6HQC7"));
            return nums;
        }
        function stop() {
            if (slots.get(definition.name) === stop)
                slots.delete(definition.name);
            const old = active;
            active = undefined;
            old?.();
        }
        const claim = () => {
            slots.get(definition.name)?.();
            slots.set(definition.name, stop);
        };
        const handle = {
            name: definition.name,
            get() {
                alive();
                return sink.read();
            },
            set(v) {
                alive();
                vector(v);
                claim();
                sink.write(v);
            },
            animate(to, timing) {
                alive();
                const b = vector(to), from = sink.read(), a = vector(from);
                claim();
                const h = parameter(view, 0, 1, (t) => sink.write(definition.interpolate
                    ? definition.interpolate(from, to, t)
                    : definition.decode(a.map((v, i) => v + (b[i] - v) * t))), timing);
                active = h.stop;
                return h;
            },
            bind(source, map) {
                alive();
                const v = map(source.get());
                vector(v);
                claim();
                sink.write(v);
                const off = source.subscribe((n) => {
                    const v = map(n);
                    vector(v);
                    sink.write(v);
                });
                active = off;
                return () => {
                    if (active === off)
                        stop();
                };
            },
            stop,
            dispose() {
                if (!disposed) {
                    disposed = true;
                    stop();
                    internals.delete(handle);
                    sink.dispose?.();
                }
            },
        };
        internals.set(handle, {
            target,
            view,
            name: definition.name,
            prepare(value) {
                alive();
                const to = value, b = vector(to), from = sink.read(), a = vector(from);
                return {
                    apply(t) {
                        alive();
                        sink.write(t === 0
                            ? from
                            : t === 1
                                ? to
                                : definition.interpolate
                                    ? definition.interpolate(from, to, t)
                                    : definition.decode(a.map((x, i) => x + (b[i] - x) * t)));
                    },
                };
            },
            claim(cancel) {
                claim();
                active = cancel;
            },
            release(cancel) {
                if (active === cancel) {
                    active = undefined;
                    if (slots.get(definition.name) === stop)
                        slots.delete(definition.name);
                }
            },
        });
        return handle;
    };
}
const api = globalThis;
const latlon = (c) => ({ latitude: c.latitude, longitude: c.longitude });
export const mapKitCoordinate = registerNativeProperty({
    name: 'jolt.mapkit/coordinate',
    units: ['latitude degrees', 'longitude degrees'],
    validate: validateCoordinate,
    encode: (v) => [v.latitude, v.longitude],
    decode: (v) => ({ latitude: v[0], longitude: v[1] }),
    interpolate: coordinate,
    create(target) {
        const isMap = target.respondsToSelector('setCenterCoordinate:animated:');
        return {
            read: () => latlon(isMap ? target.centerCoordinate : target.coordinate),
            write: (v) => {
                if (isMap)
                    target.setCenterCoordinateAnimated(v, false);
                else
                    target.coordinate = v;
            },
        };
    },
});
export const mapKitCamera = registerNativeProperty({
    name: 'jolt.mapkit/camera',
    units: [
        'latitude degrees',
        'longitude degrees',
        'altitude meters',
        'pitch degrees',
        'heading degrees',
    ],
    encode: (v) => [v.latitude, v.longitude, v.altitude, v.pitch, v.heading],
    decode: (v) => ({
        latitude: v[0],
        longitude: v[1],
        altitude: v[2],
        pitch: v[3],
        heading: v[4],
    }),
    validate(v) {
        validateCoordinate(v);
        if (v.altitude < 1 || v.pitch < 0 || v.pitch > 80)
            throw new RangeError(process.env.NODE_ENV !== 'production' ? 'Invalid camera altitude or pitch.' : joltErrorCode("JSGF2IK"));
    },
    interpolate: (a, b, t) => ({
        ...coordinate(a, b, t),
        altitude: Math.max(1, a.altitude + (b.altitude - a.altitude) * t),
        pitch: Math.max(0, Math.min(80, a.pitch + (b.pitch - a.pitch) * t)),
        heading: shortestAngle(a.heading, b.heading, t),
    }),
    create(map) {
        return {
            read: () => {
                const c = map.camera;
                return {
                    ...latlon(c.centerCoordinate),
                    altitude: c.altitude,
                    pitch: c.pitch,
                    heading: c.heading,
                };
            },
            write(v) {
                const c = map.camera.copy();
                c.centerCoordinate = { latitude: v.latitude, longitude: v.longitude };
                c.altitude = v.altitude;
                c.pitch = v.pitch;
                c.heading = v.heading;
                map.setCameraAnimated(c, false);
            },
        };
    },
});
export const sceneKitPose = registerNativeProperty({
    name: 'jolt.scenekit/pose',
    units: ['x', 'y', 'z', 'qx', 'qy', 'qz', 'qw'],
    encode: (v) => [...v.position, ...v.orientation],
    decode: (v) => ({
        position: [v[0], v[1], v[2]],
        orientation: [v[3], v[4], v[5], v[6]],
    }),
    validate(v) {
        if (v.position.length !== 3 ||
            v.orientation.length !== 4 ||
            Math.hypot(...v.orientation) < 1e-12)
            throw new RangeError(process.env.NODE_ENV !== 'production' ? 'Invalid pose.' : joltErrorCode("JRUASQX"));
    },
    interpolate: interpolatePose,
    create(node) {
        return {
            read() {
                const p = node.position, q = node.orientation;
                return { position: [p.x, p.y, p.z], orientation: [q.x, q.y, q.z, q.w] };
            },
            write(v) {
                const [x, y, z] = v.position;
                node.position = { x, y, z };
                const q = v.orientation;
                node.orientation = { x: q[0], y: q[1], z: q[2], w: q[3] };
            },
        };
    },
});
function scalar(key, property, unit, min, max) {
    return registerNativeProperty({
        name: 'jolt.scenekit/' + key,
        units: [unit],
        encode: (v) => [v],
        decode: (v) => v[0],
        validate(v) {
            if (!(v >= min && v <= max))
                throw new RangeError('Invalid ' + key);
        },
        interpolate: (a, b, t) => Math.max(min, Math.min(max, a + (b - a) * t)),
        create(target) {
            return {
                read: () => Number(target[property]),
                write: (v) => {
                    target[property] = v;
                },
            };
        },
    });
}
export const sceneKitFieldOfView = scalar('field-of-view', 'fieldOfView', 'degrees', 1, 179);
export const sceneKitLightIntensity = scalar('light-intensity', 'intensity', 'lumens', 0, Infinity);
export const sceneKitMaterialTransparency = scalar('material-transparency', 'transparency', 'fraction', 0, 1);
function color(key, which) {
    return registerNativeProperty({
        name: 'jolt.scenekit/' + key,
        units: ['packed ARGB'],
        encode: (v) => [v],
        decode: (v) => v[0],
        validate(v) {
            if (!Number.isInteger(v) || v < 0 || v > 0xffffffff)
                throw new TypeError(process.env.NODE_ENV !== 'production' ? 'Expected packed ARGB.' : joltErrorCode("JDLEC83"));
        },
        interpolate: (a, b, t) => colorMixer(a, b)(t),
        create(target) {
            const host = which === 'color' ? target : target[which], property = which === 'color' ? 'color' : 'contents';
            return {
                read: () => packed(host[property]),
                write: (v) => {
                    host[property] = nativeColor(v);
                },
            };
        },
    });
}
export const sceneKitLightColor = color('light-color', 'color');
export const sceneKitMaterialDiffuse = color('material-diffuse', 'diffuse');
export const sceneKitMaterialEmission = color('material-emission', 'emission');
export function propertyGroup(properties) {
    const entries = Object.entries(properties);
    if (!entries.length || entries.length > 64)
        throw new RangeError(process.env.NODE_ENV !== 'production' ? 'Expected 1..64 group members.' : joltErrorCode("JP41446"));
    const plans = entries.map(([name, property]) => {
        const plan = internals.get(property);
        if (!plan)
            throw new TypeError(process.env.NODE_ENV !== 'production' ? 'Expected an AppKit property.' : joltErrorCode("JK9PG0O"));
        return { name, plan };
    });
    if (plans.some(({ plan }, i) => plans
        .slice(0, i)
        .some((item) => item.plan.target === plan.target && item.plan.name === plan.name)))
        throw new TypeError(process.env.NODE_ENV !== 'production' ? 'Duplicate group channel.' : joltErrorCode("JORSSSG"));
    let disposed = false, held = false, active;
    const alive = () => {
        if (disposed)
            throw new Error(process.env.NODE_ENV !== 'production' ? 'Property group was disposed.' : joltErrorCode("JZJVN3L"));
    };
    function prepare(values) {
        alive();
        if (!values ||
            Object.keys(values).length !== plans.length ||
            plans.some(({ name }) => !Object.hasOwn(values, name)))
            throw new TypeError(process.env.NODE_ENV !== 'production' ? 'Supply exactly one value for every group member.' : joltErrorCode("JZ86RFO"));
        return plans.map(({ name, plan }) => plan.prepare(values[name]));
    }
    function stop() {
        const handle = active;
        active = undefined;
        handle?.stop();
        for (const { plan } of plans)
            plan.release(stop);
    }
    function claim() {
        stop();
        for (const { plan } of plans)
            plan.claim(stop);
    }
    return {
        get() {
            alive();
            return Object.fromEntries(entries.map(([k, p]) => [k, p.get()]));
        },
        set(values) {
            const steps = prepare(values);
            claim();
            let count = 0;
            try {
                for (const step of steps) {
                    count++;
                    step.apply(1);
                }
            }
            catch (error) {
                for (const step of steps.slice(0, count).reverse())
                    step.apply(0);
                throw error;
            }
            finally {
                stop();
            }
        },
        animate(values, timing) {
            if (held)
                throw new Error(process.env.NODE_ENV !== 'production' ? 'Resume the group before playback.' : joltErrorCode("JWYYRD0"));
            const steps = prepare(values);
            claim();
            try {
                const h = parameter(plans[0].plan.view, 0, 1, (t) => {
                    for (const step of steps)
                        step.apply(t);
                }, timing);
                active = h;
                void h.finished.then(() => {
                    if (active === h)
                        stop();
                });
                return h;
            }
            catch (error) {
                stop();
                throw error;
            }
        },
        stop,
        suspend() {
            held = true;
            active?.suspend();
        },
        resume() {
            held = false;
            active?.resume();
        },
        dispose() {
            disposed = true;
            stop();
        },
    };
}
import { errorCode as joltErrorCode } from '../core/error-code.js'
//# sourceMappingURL=appkit-properties.js.map