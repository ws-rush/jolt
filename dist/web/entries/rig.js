import { call, use } from '../engine.js';
import { rig2d as rig2dInRig } from '../features/rig.js';
export function rig2d(motion, ...args) {
    return use(motion, (runtime) => call(rig2dInRig, runtime, args));
}
//# sourceMappingURL=rig.js.map