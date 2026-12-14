import { call, use } from '../engine.js';
import { blur as blurInBlur } from '../features/blur.js';
export function blur(motion, ...args) {
    return use(motion, (runtime) => call(blurInBlur, runtime, args));
}
//# sourceMappingURL=blur.js.map