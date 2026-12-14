import { createKeyboardSubscription, createKeyboardFollower, } from '../keyboard.js';
import { platformHost } from './hosts.js';
import { motionValue } from './motion-value.js';
import { bindInLayer } from './values.js';
export function onKeyboard(runtime, callback) {
    runtime.assert();
    return createKeyboardSubscription(callback, platformHost(runtime));
}
export function followKeyboard(runtime, target, options = {}) {
    runtime.assert();
    return createKeyboardFollower(target, options, {
        ...platformHost(runtime),
        bindLayer: bindInLayer.bind(undefined, runtime),
        motionValue: motionValue.bind(undefined, runtime),
    });
}
//# sourceMappingURL=keyboard.js.map