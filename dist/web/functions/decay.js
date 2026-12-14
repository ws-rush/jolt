import { call, use } from '../engine.js';
import { decay as decayInDecay } from '../features/decay.js';
export function decay(motion, ...args) {
    return use(motion, (runtime) => call(decayInDecay, runtime, args));
}
//# sourceMappingURL=decay.js.map