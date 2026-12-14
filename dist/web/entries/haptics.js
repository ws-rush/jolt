import { call, use } from '../engine.js';
import { haptic as hapticInHaptics } from '../features/haptics.js';
export function haptic(motion, ...args) {
    return use(motion, (runtime) => call(hapticInHaptics, runtime, args));
}
//# sourceMappingURL=haptics.js.map