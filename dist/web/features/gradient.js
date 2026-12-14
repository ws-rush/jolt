import { createGradient } from '../gradient.js';
import { effectHost } from './hosts.js';
export function gradient(runtime, target, options) {
    runtime.assert();
    return createGradient(target, options, effectHost(runtime));
}
//# sourceMappingURL=gradient.js.map