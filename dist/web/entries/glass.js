import { call, use } from '../engine.js';
import { glass as glassInGlass } from '../features/glass.js';
export function glass(motion, ...args) {
    return use(motion, (runtime) => call(glassInGlass, runtime, args));
}
//# sourceMappingURL=glass.js.map