import { call, use } from '../engine.js';
import { reorder as reorderInReorder } from '../features/reorder.js';
export function reorder(motion, ...args) {
    return use(motion, (runtime) => call(reorderInReorder, runtime, args));
}
//# sourceMappingURL=reorder.js.map