import { call, use } from '../engine.js';
import { animateItems as animateItemsInItems } from '../features/items.js';
export function animateItems(motion, ...args) {
    return use(motion, (runtime) => call(animateItemsInItems, runtime, args));
}
//# sourceMappingURL=items.js.map