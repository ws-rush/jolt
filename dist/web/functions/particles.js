import { call, use } from '../engine.js';
import { confetti as confettiInParticles, particles as particlesInParticles, } from '../features/particles.js';
export function particles(motion, ...args) {
    return use(motion, (runtime) => call(particlesInParticles, runtime, args));
}
export function confetti(motion, ...args) {
    return use(motion, (runtime) => call(confettiInParticles, runtime, args));
}
//# sourceMappingURL=particles.js.map