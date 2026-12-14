import { call, use } from '../engine.js';
import { conceal as concealInReveal, reveal as revealInReveal, } from '../features/reveal.js';
export function reveal(motion, ...args) {
    return use(motion, (runtime) => call(revealInReveal, runtime, args));
}
export function conceal(motion, ...args) {
    return use(motion, (runtime) => call(concealInReveal, runtime, args));
}
//# sourceMappingURL=reveal.js.map