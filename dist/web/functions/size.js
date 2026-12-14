import { call, use } from '../engine.js';
import { animateSize as animateSizeInSize } from '../features/size.js';
export function animateSize(motion, ...args) {
    return use(motion, (runtime) => call(animateSizeInSize, runtime, args));
}
//# sourceMappingURL=size.js.map