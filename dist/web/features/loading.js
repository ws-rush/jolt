import { createShimmer, createLoader, } from '../loading.js';
import { effectHost } from './hosts.js';
export function shimmer(runtime, target, options = {}) {
    runtime.assert();
    return createShimmer(target, options, effectHost(runtime));
}
export function loader(runtime, target, options = {}) {
    runtime.assert();
    return createLoader(target, options, effectHost(runtime));
}
//# sourceMappingURL=loading.js.map