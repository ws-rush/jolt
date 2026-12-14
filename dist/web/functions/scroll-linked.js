import { createScrollLinked } from '../scroll-links.js';
import { valueFeature } from '../value-host.js';
export function scrollLinked(motion, ...args) {
    return valueFeature(motion, (values, host) => createScrollLinked(values, host, args[0], args[1], args[2], args[3]));
}
//# sourceMappingURL=scroll-linked.js.map