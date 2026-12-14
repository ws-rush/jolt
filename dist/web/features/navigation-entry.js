import { createNavigationEntry, } from '../navigation-entry.js';
import { platformHost } from './hosts.js';
import { sharedLayout } from './shared-layout.js';
export function sharedNavigationEntry(runtime, container, options) {
    runtime.assert();
    return createNavigationEntry(container, options, {
        ...platformHost(runtime),
        sharedLayout: sharedLayout.bind(undefined, runtime),
    });
}
//# sourceMappingURL=navigation-entry.js.map