import { call, use } from '../engine.js';
import { viewportEnter as viewportEnterInViewport } from '../features/viewport.js';
export function viewportEnter(motion, ...args) {
    return use(motion, (runtime) => call(viewportEnterInViewport, runtime, args));
}
//# sourceMappingURL=viewport.js.map