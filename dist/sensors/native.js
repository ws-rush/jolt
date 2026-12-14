import { Application, isIOS } from '@nativescript/core';
import { nativeLiveNode } from '../live-spring-driver.js';
import { liveValueInput } from '../motion-value.js';
import { nativeSensorReplays } from './replay.js';
const drivers = new WeakMap();
export function rememberSensorDriver(source, driver) {
    drivers.set(source, driver);
}
export function sensorDriver(source) {
    const driver = drivers.get(source);
    if (!driver || source.disposed)
        throw new Error(process.env.NODE_ENV !== 'production' ? 'Expected a live Jolt sensor.' : joltErrorCode("J5J76LF"));
    return driver;
}
let override;
export function setSensorFactory(factory) {
    override = factory;
}
export const createSensorDriver = (kind, options, values, changed) => {
    if (override)
        return override(kind, options, values, changed);
    const nodes = values.map((value) => nativeLiveNode(liveValueInput(value).node));
    let replays;
    const notify = () => {
        replays?.refresh();
        changed();
    };
    if (isIOS) {
        if (typeof JoltSensorSource === 'undefined')
            throw new Error(process.env.NODE_ENV !== 'production' ? 'Rebuild the native app to use sensor().' : joltErrorCode("JUUS2LC"));
        const native = JoltSensorSource.createOptionsOnState(kind, JSON.stringify(options), notify);
        replays = nativeSensorReplays({
            begin: (trace, manual) => native.replayManual(trace, manual),
            state: () => JSON.parse(native.replayState()),
            advance: (at) => native.advanceReplay(at),
            pause: () => native.pauseReplay(),
            play: () => native.playReplay(),
            stop: () => native.stopReplay(),
        });
        nodes.forEach((node, index) => native.connectIndex(node, index));
        return {
            enabled: (active, paused) => native.setEnabledPaused(active, paused),
            snapshot: () => JSON.parse(native.snapshot()),
            recenter: () => native.recenter(),
            replay: (trace, options) => replays.replay(trace, options),
            dispose: () => {
                replays?.dispose();
                native.dispose();
            },
        };
    }
    if (typeof org === 'undefined' ||
        typeof org.rafaelaugusto.jolt.SensorSource !== 'function')
        throw new Error(process.env.NODE_ENV !== 'production' ? 'Rebuild the native app to use sensor().' : joltErrorCode("JUUS2LC"));
    const native = new org.rafaelaugusto.jolt.SensorSource(Application.android.context, kind, JSON.stringify(options), new org.rafaelaugusto.jolt.SensorSource.Listener({ changed: notify }));
    replays = nativeSensorReplays({
        begin: (trace, manual) => native.replay(trace, manual),
        state: () => JSON.parse(native.replayState()),
        advance: (at) => native.advanceReplay(at),
        pause: () => native.pauseReplay(),
        play: () => native.playReplay(),
        stop: () => native.stopReplay(),
    });
    nodes.forEach((node, index) => native.connect(node, index));
    return {
        enabled: (active, paused) => native.setEnabled(active, paused),
        snapshot: () => JSON.parse(native.snapshot()),
        recenter: () => native.recenter(),
        replay: (trace, options) => replays.replay(trace, options),
        dispose: () => {
            replays?.dispose();
            native.dispose();
        },
    };
};
import { errorCode as joltErrorCode } from '../core/error-code.js'
//# sourceMappingURL=native.js.map