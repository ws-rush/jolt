import { requestHaptic } from '../haptics.js';
import { effectHost } from './hosts.js';
export function haptic(runtime, style) {
    runtime.assert();
    return requestHaptic(style, effectHost(runtime));
}
//# sourceMappingURL=haptics.js.map