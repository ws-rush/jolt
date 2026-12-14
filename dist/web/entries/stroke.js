import { call, use } from '../engine.js';
import { drawPath as drawPathInStroke } from '../features/stroke.js';
export function drawPath(motion, ...args) {
    return use(motion, (runtime) => call(drawPathInStroke, runtime, args));
}
//# sourceMappingURL=stroke.js.map