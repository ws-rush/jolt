import { call, use } from '../engine.js';
import { liquid as liquidInLiquid } from '../features/liquid.js';
export function liquid(motion, ...args) {
    return use(motion, (runtime) => call(liquidInLiquid, runtime, args));
}
//# sourceMappingURL=liquid.js.map