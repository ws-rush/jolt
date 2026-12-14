import { call, use } from '../engine.js';
import { motionBehaviors as motionBehaviorsInBehaviors } from '../features/behaviors.js';
export function motionBehaviors(motion, ...args) {
    return use(motion, (runtime) => call(motionBehaviorsInBehaviors, runtime, args));
}
//# sourceMappingURL=behaviors.js.map