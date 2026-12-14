import { createSensor, SensorValueNode, } from '../sensors.js';
import { platformHost } from './hosts.js';
import { valueHandle } from './values.js';
export function sensor(runtime, kind, options = {}) {
    runtime.assert();
    return createSensor(kind, options, platformHost(runtime), (initial) => {
        const node = new SensorValueNode(runtime.scheduler, initial, runtime.report, () => runtime.values.delete(node));
        return { node, value: valueHandle(runtime, node, node.readableHandle()) };
    });
}
//# sourceMappingURL=sensors.js.map