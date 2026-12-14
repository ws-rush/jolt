import { Application, Trace } from '@nativescript/core';
import { onReducedMotion, reducedMotion } from '../config.js';
import { motionValue, springValue, liveValueInput, } from '../motion-value.js';
import { createSensorDriver, rememberSensorDriver } from './native.js';
import { sensorKinds, sensorUnits } from '../core/sensor-kinds.js';
export function sensor(kind, options = {}) {
    if (!sensorKinds.includes(kind))
        throw new TypeError(process.env.NODE_ENV !== 'production' ? 'Unknown sensor kind.' : joltErrorCode("JMRSQVL"));
    if (!options || typeof options !== 'object')
        throw new TypeError(process.env.NODE_ENV !== 'production' ? 'Expected sensor options.' : joltErrorCode("JI7YC0V"));
    const interval = options.interval ?? 'auto';
    if (interval !== 'auto' &&
        (!Number.isFinite(interval) || interval < 5 || interval > 1000))
        throw new RangeError(process.env.NODE_ENV !== 'production' ? 'Sensor interval must be auto or 5–1000 milliseconds.' : joltErrorCode("J995PDN"));
    const coordinates = options.coordinates ?? 'interface';
    if (!['device', 'interface'].includes(coordinates))
        throw new TypeError(process.env.NODE_ENV !== 'production' ? 'Invalid sensor coordinates.' : joltErrorCode("J032BUX"));
    if (options.reducedMotion !== undefined &&
        !['pause', 'continue'].includes(options.reducedMotion))
        throw new TypeError(process.env.NODE_ENV !== 'production' ? 'Invalid reduced-motion sensor policy.' : joltErrorCode("JPFARTF"));
    if (options.onStatus !== undefined && typeof options.onStatus !== 'function')
        throw new TypeError(process.env.NODE_ENV !== 'production' ? 'onStatus must be a function.' : joltErrorCode("JNU540L"));
    if (options.scope?.disposed || options.scope?.suspended)
        throw new Error(process.env.NODE_ENV !== 'production' ? 'Sensor scope must be active.' : joltErrorCode("JV9AUCX"));
    const nodes = [];
    const releases = [];
    let native, ended = false, held = false, background = false;
    let lastStatus;
    const demand = new Set();
    const blocked = () => held || background || (options.reducedMotion !== 'continue' && reducedMotion());
    const changed = () => {
        if (!native || ended)
            return;
        const status = native.snapshot().status;
        for (const value of nodes)
            liveValueInput(value).active(status === 'active' || status === 'replaying' || status === 'starting');
        if (status !== lastStatus) {
            lastStatus = status;
            try {
                options.onStatus?.(status);
            }
            catch (error) {
                Trace.write(`Jolt sensor status listener failed: ${String(error)}`, Trace.categories.Error, Trace.messageType.error);
            }
        }
    };
    const update = () => {
        native?.enabled(demand.size > 0 && !blocked(), blocked());
        changed();
    };
    const suspend = () => {
        background = true;
        update();
    };
    const resume = () => {
        background = false;
        update();
    };
    try {
        for (let i = 0; i < (kind === 'rotation' ? 7 : 3); i++)
            nodes.push(springValue(motionValue(kind === 'rotation' && i === 6 ? 1 : 0), { duration: 0 }));
        native = createSensorDriver(kind, { interval: interval === 'auto' ? 0 : interval, coordinates }, nodes, changed);
        nodes.forEach((value, i) => releases.push(liveValueInput(value).demand((active) => {
            if (active)
                demand.add(i);
            else
                demand.delete(i);
            update();
        })));
        releases.push(onReducedMotion(update));
        Application.on(Application.suspendEvent, suspend);
        Application.on(Application.resumeEvent, resume);
        releases.push(() => {
            Application.off(Application.suspendEvent, suspend);
            Application.off(Application.resumeEvent, resume);
        });
        const source = {
            kind,
            unit: sensorUnits[kind],
            x: nodes[0],
            y: nodes[1],
            z: nodes[2],
            ...(kind === 'rotation'
                ? {
                    quaternion: Object.freeze({
                        x: nodes[3],
                        y: nodes[4],
                        z: nodes[5],
                        w: nodes[6],
                    }),
                    recenter: () => {
                        if (!ended)
                            native.recenter();
                    },
                }
                : {}),
            get status() {
                return ended ? 'disposed' : native.snapshot().status;
            },
            get available() {
                return native.snapshot().available;
            },
            get paused() {
                return held;
            },
            get disposed() {
                return ended;
            },
            snapshot() {
                return {
                    ...native.snapshot(),
                    ...(ended ? { status: 'disposed' } : {}),
                };
            },
            pause() {
                if (!ended) {
                    held = true;
                    update();
                }
            },
            play() {
                if (!ended) {
                    if (native.snapshot().status === 'error')
                        native.enabled(false, true);
                    held = false;
                    update();
                }
            },
            dispose() {
                if (ended)
                    return;
                ended = true;
                native.dispose();
                releases.splice(0).forEach((release) => release());
                nodes.forEach((value) => value.dispose());
            },
        };
        rememberSensorDriver(source, native);
        options.scope?.add(source);
        changed();
        return source;
    }
    catch (error) {
        ended = true;
        native?.dispose();
        releases.forEach((release) => release());
        nodes.forEach((value) => value.dispose());
        throw error;
    }
}
import { errorCode as joltErrorCode } from '../core/error-code.js'
//# sourceMappingURL=index.js.map