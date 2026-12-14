import { call, use } from '../engine.js';
import { sharedNavigationEntry as sharedNavigationEntryInNavigationEntry } from '../features/navigation-entry.js';
export function sharedNavigationEntry(motion, ...args) {
    return use(motion, (runtime) => call(sharedNavigationEntryInNavigationEntry, runtime, args));
}
//# sourceMappingURL=navigation-entry.js.map