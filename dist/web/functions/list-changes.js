import { call, use } from '../engine.js';
import { listChanges as listChangesInListChanges } from '../features/list-changes.js';
export function listChanges(motion, ...args) {
    return use(motion, (runtime) => call(listChangesInListChanges, runtime, args));
}
//# sourceMappingURL=list-changes.js.map