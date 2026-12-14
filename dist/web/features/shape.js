import { createShape } from '../shape.js';
import { effectHost } from './hosts.js';
export function shape(runtime, target, options) {
    runtime.assert();
    return createShape(target, options, effectHost(runtime));
}
//# sourceMappingURL=shape.js.map