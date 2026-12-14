import { call, use } from '../engine.js';
import { gradientText as gradientTextInGradientText } from '../features/gradient-text.js';
export function gradientText(motion, ...args) {
    return use(motion, (runtime) => call(gradientTextInGradientText, runtime, args));
}
//# sourceMappingURL=gradient-text.js.map