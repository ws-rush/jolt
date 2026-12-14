import { call, use } from '../engine.js';
import { scrollHeader as scrollHeaderInScrollHeader } from '../features/scroll-header.js';
export function scrollHeader(motion, ...args) {
    return use(motion, (runtime) => call(scrollHeaderInScrollHeader, runtime, args));
}
//# sourceMappingURL=scroll-header.js.map