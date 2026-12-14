import { call, use } from '../engine.js';
import { zoomable as zoomableInZoom } from '../features/zoom.js';
export function zoomable(motion, ...args) {
    return use(motion, (runtime) => call(zoomableInZoom, runtime, args));
}
//# sourceMappingURL=zoom.js.map