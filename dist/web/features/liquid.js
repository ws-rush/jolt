import { createLiquid } from '../liquid.js';
import { effectHost } from './hosts.js';
export function liquid(runtime, target, options = {}) {
    runtime.assert();
    return createLiquid(target, options, effectHost(runtime));
}
//# sourceMappingURL=liquid.js.map