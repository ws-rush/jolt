import { decayPlans } from '../decay.js';
export function decay(runtime, target, velocity, options) {
    runtime.assert();
    const targets = runtime.targets(target), plans = decayPlans(velocity, options);
    return runtime.play(targets, {}, undefined, undefined, targets.map(() => plans));
}
//# sourceMappingURL=decay.js.map