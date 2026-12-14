import { SpringValueNode } from './spring-value.js';
import { MotionInputNode } from './value.js';
import { valueHandle } from './value-host.js';
export function createMotionValue(values, initial) {
    const node = new MotionInputNode(values.share.scheduler, initial, values.report, () => values.share.values.delete(node));
    return valueHandle(values, node, node.handle());
}
export function createSpringValue(values, source, options = {}) {
    const input = values.share.nodes.get(source);
    if (!input || input.disposed || input.kind !== 'number')
        throw new TypeError(process.env.NODE_ENV !== 'production' ? 'A continuous spring requires a live input motion value from this runtime.' : joltErrorCode("J6GY7KS"));
    const node = new SpringValueNode(values.share.scheduler, input, options, () => ({ reduced: values.reduced(), timeScale: values.timeScale() }), values.report, () => values.share.values.delete(node));
    return valueHandle(values, node, node.springHandle());
}
import { errorCode as joltErrorCode } from '../core/error-code.js'
//# sourceMappingURL=motion-values.js.map