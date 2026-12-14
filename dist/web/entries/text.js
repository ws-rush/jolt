import { call, use } from '../engine.js';
import { animateText as animateTextInText, rollTo as rollToInText, } from '../features/text.js';
export function animateText(motion, ...args) {
    return use(motion, (runtime) => call(animateTextInText, runtime, args));
}
export function rollTo(motion, ...args) {
    return use(motion, (runtime) => call(rollToInText, runtime, args));
}
//# sourceMappingURL=text.js.map