import { call, use } from '../engine.js';
import { animateLayout as animateLayoutInLayout } from '../features/layout.js';
export function animateLayout(motion, ...args) {
    return use(motion, (runtime) => call(animateLayoutInLayout, runtime, args));
}
//# sourceMappingURL=layout.js.map