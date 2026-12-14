import { PropertyTarget, createPropertyGroup, } from '../property.js';
import { effectHost } from './hosts.js';
export function property(runtime, target, definition) {
    runtime.assert();
    const property = new PropertyTarget(target, definition, effectHost(runtime), () => {
        runtime.propertyResources.delete(property);
    });
    runtime.propertyResources.add(property);
    return property;
}
export function propertyGroup(runtime, properties) {
    runtime.assert();
    const group = createPropertyGroup(properties, effectHost(runtime), () => {
        runtime.propertyResources.delete(group);
    });
    runtime.propertyResources.add(group);
    return group;
}
//# sourceMappingURL=property.js.map