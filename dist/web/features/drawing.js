import { createDrawing } from '../drawing.js';
import { effectHost } from './hosts.js';
export function drawBatch(runtime, target, options) {
    runtime.assert();
    return createDrawing(target, options, effectHost(runtime));
}
//# sourceMappingURL=drawing.js.map