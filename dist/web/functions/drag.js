import { call, use } from '../engine.js';
import { drag as dragInDrag } from '../features/drag.js';
export function drag(motion, ...args) {
    return use(motion, (runtime) => call(dragInDrag, runtime, args));
}
//# sourceMappingURL=drag.js.map