import { createGradientText } from '../gradient-text.js';
import { effectHost } from './hosts.js';
export function gradientText(runtime, target, options) {
    runtime.assert();
    return createGradientText(target, options, effectHost(runtime));
}
//# sourceMappingURL=gradient-text.js.map