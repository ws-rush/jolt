import { createImageEffect, } from '../image-effect.js';
import { effectHost } from './hosts.js';
export function imageEffect(runtime, target, effect, options = {}) {
    runtime.assert();
    return createImageEffect(target, effect, options, effectHost(runtime));
}
//# sourceMappingURL=image-effect.js.map