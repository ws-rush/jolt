import { createParticles, createConfetti, } from '../particles.js';
import { effectHost } from './hosts.js';
export function particles(runtime, target, options = {}) {
    runtime.assert();
    return createParticles(target, options, effectHost(runtime));
}
export function confetti(runtime, target, options = {}) {
    runtime.assert();
    return createConfetti(target, options, effectHost(runtime));
}
//# sourceMappingURL=particles.js.map