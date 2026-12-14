import { call, use } from '../engine.js';
import { interactiveNavigation as interactiveNavigationInInteractiveNavigation } from '../features/interactive-navigation.js';
export function interactiveNavigation(motion, ...args) {
    return use(motion, (runtime) => call(interactiveNavigationInInteractiveNavigation, runtime, args));
}
//# sourceMappingURL=interactive-navigation.js.map