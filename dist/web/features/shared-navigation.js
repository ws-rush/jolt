import { createSharedNavigation, } from '../shared-navigation.js';
import { platformHost } from './hosts.js';
import { sharedLayout } from './shared-layout.js';
export function sharedNavigation(runtime, container, options = {}) {
    runtime.assert();
    return createSharedNavigation(container, options, {
        ...platformHost(runtime),
        sharedLayout: sharedLayout.bind(undefined, runtime),
    });
}
//# sourceMappingURL=shared-navigation.js.map