import { createInteractiveNavigation, } from '../interactive-navigation.js';
import { gestures } from './gestures.js';
import { platformHost } from './hosts.js';
import { bindInLayer } from './values.js';
export function interactiveNavigation(runtime, target, options) {
    runtime.assert();
    return createInteractiveNavigation(target, options, {
        ...platformHost(runtime),
        bindLayer: bindInLayer.bind(undefined, runtime),
        gestures: gestures.bind(undefined, runtime),
    });
}
//# sourceMappingURL=interactive-navigation.js.map