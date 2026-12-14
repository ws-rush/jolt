import { createInteractiveModal, } from '../interactive-modal.js';
import { gestures } from './gestures.js';
import { platformHost } from './hosts.js';
import { bindInLayer } from './values.js';
export function interactiveModal(runtime, target, options = {}) {
    runtime.assert();
    return createInteractiveModal(target, options, {
        ...platformHost(runtime),
        bindLayer: bindInLayer.bind(undefined, runtime),
        gestures: gestures.bind(undefined, runtime),
    });
}
//# sourceMappingURL=interactive-modal.js.map