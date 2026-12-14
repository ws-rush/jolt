import { createGlass } from '../glass.js';
import { effectHost } from './hosts.js';
export function glass(runtime, target, options = {}) {
    runtime.assert();
    return createGlass(target, options, effectHost(runtime));
}
//# sourceMappingURL=glass.js.map