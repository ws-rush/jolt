import { bindValues } from '../bindings.js';
import { createMotionValue } from '../motion-values.js';
import { valueFeature } from '../value-host.js';
import { createValuePlayer } from '../value-player.js';
export function motionValue(motion, ...args) {
    return valueFeature(motion, (values) => {
        values.share.valuePlayer ??= createValuePlayer(values);
        return createMotionValue(values, args[0]);
    }, true);
}
export function bind(motion, ...args) {
    return valueFeature(motion, (_, host) => {
        const binding = bindValues(host, args[0], args[1]);
        return { dispose: binding.dispose };
    });
}
//# sourceMappingURL=values.js.map