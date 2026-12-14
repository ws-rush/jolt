import { call, use } from '../engine.js';
import { imageEffect as imageEffectInImageEffect } from '../features/image-effect.js';
export function imageEffect(motion, ...args) {
    return use(motion, (runtime) => call(imageEffectInImageEffect, runtime, args));
}
//# sourceMappingURL=image-effect.js.map