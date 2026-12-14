import { createSpringValue } from '../motion-values.js';
import { valueFeature } from '../value-host.js';
export function springValue(motion, ...args) {
    return valueFeature(motion, (values) => createSpringValue(values, args[0], args[1]));
}
//# sourceMappingURL=spring-value.js.map