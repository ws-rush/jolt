import { call, use } from '../engine.js';
import { dropZones as dropZonesInDropZones } from '../features/drop-zones.js';
export function dropZones(motion, ...args) {
    return use(motion, (runtime) => call(dropZonesInDropZones, runtime, args));
}
//# sourceMappingURL=drop-zones.js.map