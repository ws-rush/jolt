import { createBlur } from '../blur.js';
import { effectHost } from './hosts.js';
export function blur(runtime, target, options = {}) {
    runtime.assert();
    return createBlur(target, options, effectHost(runtime));
}
//# sourceMappingURL=blur.js.map