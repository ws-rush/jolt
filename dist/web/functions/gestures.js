import { call, use } from '../engine.js';
import { gestures as gesturesInGestures } from '../features/gestures.js';
export function gestures(motion, ...args) {
    return use(motion, (runtime) => call(gesturesInGestures, runtime, args));
}
//# sourceMappingURL=gestures.js.map