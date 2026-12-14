import { call, use } from '../engine.js';
import { property as propertyInProperty, propertyGroup as propertyGroupInProperty, } from '../features/property.js';
export function property(motion, ...args) {
    return use(motion, (runtime) => call(propertyInProperty, runtime, args), true);
}
export function propertyGroup(motion, ...args) {
    return use(motion, (runtime) => call(propertyGroupInProperty, runtime, args), true);
}
//# sourceMappingURL=property.js.map