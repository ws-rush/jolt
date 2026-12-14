import { sensorDriver } from '../sensors/native.js';
import { validateSensorSamples, } from '../core/sensor-replay.js';
/** Play finite test inputs through the native sensor pipeline; hardware is detached during playback. */
export function replaySensor(source, samples, options = {}) {
    const checked = validateSensorSamples(source.kind, samples);
    if (options.manual !== undefined && typeof options.manual !== 'boolean')
        throw new TypeError(process.env.NODE_ENV !== 'production' ? 'manual must be boolean.' : joltErrorCode("JN0PXW1"));
    return sensorDriver(source).replay(JSON.stringify(checked), options);
}
import { errorCode as joltErrorCode } from '../core/error-code.js'
//# sourceMappingURL=sensors.js.map