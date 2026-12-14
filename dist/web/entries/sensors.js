import { call, use } from '../engine.js';
import { sensor as sensorInSensors } from '../features/sensors.js';
export function sensor(motion, ...args) {
    return use(motion, (runtime) => call(sensorInSensors, runtime, args));
}
//# sourceMappingURL=sensors.js.map