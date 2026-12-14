import { createReveal } from '../reveal.js';
import { effectHost } from './hosts.js';
export function reveal(runtime, target, options = {}) {
    runtime.assert();
    return createReveal(target, true, options, effectHost(runtime));
}
export function conceal(runtime, target, options = {}) {
    runtime.assert();
    return createReveal(target, false, options, effectHost(runtime));
}
//# sourceMappingURL=reveal.js.map