const drivers = new WeakMap();
export function registerSensorReplay(source, driver) {
    drivers.set(source, driver);
    return () => drivers.delete(source);
}
export function sensorReplayDriver(source) {
    const driver = drivers.get(source);
    if (!driver)
        throw new TypeError(process.env.NODE_ENV !== 'production' ? 'Replay requires a live Web sensor from this Jolt module.' : joltErrorCode("JTT977K"));
    return driver;
}
import { errorCode as joltErrorCode } from '../core/error-code.js'
//# sourceMappingURL=sensor-replay-bridge.js.map