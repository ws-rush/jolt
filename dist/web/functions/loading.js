import { call, use } from '../engine.js';
import { loader as loaderInLoading, shimmer as shimmerInLoading, } from '../features/loading.js';
export function shimmer(motion, ...args) {
    return use(motion, (runtime) => call(shimmerInLoading, runtime, args));
}
export function loader(motion, ...args) {
    return use(motion, (runtime) => call(loaderInLoading, runtime, args));
}
//# sourceMappingURL=loading.js.map