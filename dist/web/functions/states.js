import { call, use } from '../engine.js';
import { motionStates as motionStatesInStates } from '../features/states.js';
export function motionStates(motion, ...args) {
    return use(motion, (runtime) => call(motionStatesInStates, runtime, args));
}
//# sourceMappingURL=states.js.map