import { call, use } from '../engine.js';
import { interactiveModal as interactiveModalInInteractiveModal } from '../features/interactive-modal.js';
export function interactiveModal(motion, ...args) {
    return use(motion, (runtime) => call(interactiveModalInInteractiveModal, runtime, args));
}
//# sourceMappingURL=interactive-modal.js.map