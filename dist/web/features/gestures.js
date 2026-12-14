import { createGestures } from '../gestures.js';
import { interactionHost } from './hosts.js';
import { motionValue } from './motion-value.js';
export function gestures(runtime, target, options = {}) {
    runtime.assert();
    runtime.targets(target);
    if (runtime.drags.has(target) ||
        (!runtime.gestureInputs.get(target)?.disposed && runtime.gestureInputs.has(target)))
        throw new Error(process.env.NODE_ENV !== 'production' ? 'The surface already has gesture input.' : joltErrorCode("JY0A29Q"));
    const handle = createGestures(target, options, {
        ...interactionHost(runtime),
        motionValue: motionValue.bind(undefined, runtime),
    });
    runtime.gestureInputs.set(target, handle);
    return handle;
}
import { errorCode as joltErrorCode } from '../../core/error-code.js'
//# sourceMappingURL=gestures.js.map