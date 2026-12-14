import { call, use } from '../engine.js';
import { shape as shapeInShape } from '../features/shape.js';
export function shape(motion, ...args) {
    return use(motion, (runtime) => call(shapeInShape, runtime, args));
}
//# sourceMappingURL=shape.js.map