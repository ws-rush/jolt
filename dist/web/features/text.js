import { createTextAnimation, createRoll, } from '../text-effect.js';
import { effectHost } from './hosts.js';
export function animateText(runtime, target, options = {}) {
    runtime.assert();
    return createTextAnimation(target, options, effectHost(runtime));
}
export function rollTo(runtime, target, value, options = {}) {
    runtime.assert();
    return createRoll(target, value, options, effectHost(runtime));
}
//# sourceMappingURL=text.js.map