import { createScrollValue } from '../scroll-links.js';
import { engineValues } from '../value-host.js';
import { installValues } from '../value-system.js';
export function scrollValue(runtime, source = runtime.document, options) {
    runtime.assert();
    installValues(runtime);
    return createScrollValue(engineValues(runtime), { engine: runtime }, source, options);
}
//# sourceMappingURL=scroll-value.js.map