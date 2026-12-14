import { createScrollValue } from '../scroll-links.js';
import { valueFeature } from '../value-host.js';
export function scrollValue(motion, ...args) {
    return valueFeature(motion, (values, host) => createScrollValue(values, host, args[0], args[1]));
}
//# sourceMappingURL=scroll-value.js.map