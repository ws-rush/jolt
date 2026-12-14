import { call, use } from '../engine.js';
import { sharedLayout as sharedLayoutInSharedLayout } from '../features/shared-layout.js';
export function sharedLayout(motion, ...args) {
    return use(motion, (runtime) => call(sharedLayoutInSharedLayout, runtime, args));
}
//# sourceMappingURL=shared-layout.js.map