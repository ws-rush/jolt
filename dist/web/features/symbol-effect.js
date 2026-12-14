import { createSymbolEffect, } from '../symbol-effect.js';
import { platformHost } from './hosts.js';
export function symbolEffect(runtime, target, effect, options = {}) {
    runtime.assert();
    return createSymbolEffect(target, effect, options, platformHost(runtime));
}
//# sourceMappingURL=symbol-effect.js.map