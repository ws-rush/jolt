import { call, use } from '../engine.js';
import { sharedNavigation as sharedNavigationInSharedNavigation } from '../features/shared-navigation.js';
export function sharedNavigation(motion, ...args) {
    return use(motion, (runtime) => call(sharedNavigationInSharedNavigation, runtime, args));
}
//# sourceMappingURL=shared-navigation.js.map