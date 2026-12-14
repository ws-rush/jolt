import { call, use } from '../engine.js';
import { gradient as gradientInGradient } from '../features/gradient.js';
export function gradient(motion, ...args) {
    return use(motion, (runtime) => call(gradientInGradient, runtime, args));
}
//# sourceMappingURL=gradient.js.map