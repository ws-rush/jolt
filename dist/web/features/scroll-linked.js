import { createScrollLinked } from '../scroll-links.js';
import { engineValues } from '../value-host.js';
import { installValues } from '../value-system.js';
export function scrollLinked(runtime, source, target, frames, options) {
    runtime.assert();
    installValues(runtime);
    return createScrollLinked(engineValues(runtime), { engine: runtime }, source, target, frames, options);
}
//# sourceMappingURL=scroll-linked.js.map