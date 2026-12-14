import { bindOnEngine } from '../engine-bindings.js';
import { installValues } from '../value-system.js';
import { engineValues, valueHandle as sharedHandle } from '../value-host.js';
export * from '../value-system.js';
export function valueHandle(runtime, node, handle) {
    installValues(runtime);
    return sharedHandle(engineValues(runtime), node, handle);
}
export function bind(runtime, target, values) {
    const binding = bindInLayer(runtime, target, values);
    return { dispose: binding.dispose };
}
export function bindInLayer(runtime, target, values, layer) {
    installValues(runtime);
    return bindOnEngine(runtime, target, values, layer);
}
//# sourceMappingURL=values.js.map