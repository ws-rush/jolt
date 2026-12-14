import { createSpringValue } from '../motion-values.js';
import { engineValues } from '../value-host.js';
import { installValues } from '../value-system.js';
export function springValue(runtime, source, options = {}) {
    runtime.assert();
    installValues(runtime);
    return createSpringValue(engineValues(runtime), source, options);
}
//# sourceMappingURL=spring-value.js.map