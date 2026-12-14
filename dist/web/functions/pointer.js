import { call, use } from '../engine.js';
import { pointerFollow as pointerFollowInPointer } from '../features/pointer.js';
export function pointerFollow(motion, ...args) {
    return use(motion, (runtime) => call(pointerFollowInPointer, runtime, args));
}
//# sourceMappingURL=pointer.js.map