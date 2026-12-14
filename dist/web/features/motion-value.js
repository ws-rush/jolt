import { createMotionValue } from '../motion-values.js';
import { engineValues } from '../value-host.js';
import { installValues } from '../value-system.js';
export function motionValue(runtime, initial) {
    runtime.assert();
    installValues(runtime);
    return createMotionValue(engineValues(runtime), initial);
}
//# sourceMappingURL=motion-value.js.map