import { call, use } from '../engine.js';
import { drawBatch as drawBatchInDrawing } from '../features/drawing.js';
export function drawBatch(motion, ...args) {
    return use(motion, (runtime) => call(drawBatchInDrawing, runtime, args), true);
}
//# sourceMappingURL=drawing.js.map