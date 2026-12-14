import { call, use } from '../engine.js';
import { physicsWorld as physicsWorldInPhysics } from '../features/physics.js';
export function physicsWorld(motion, ...args) {
    return use(motion, (runtime) => call(physicsWorldInPhysics, runtime, args));
}
//# sourceMappingURL=physics.js.map