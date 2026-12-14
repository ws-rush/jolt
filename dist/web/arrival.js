import { checkStagger } from '../core/stagger.js';
import { preparation } from './plan.js';
/** One target's plans before stagger, and the stagger for the targets that enter together. */
export function prepareArrival(animation, options, presets) {
    const { stagger, plan } = preparation(animation, options, presets, false);
    return { plans: plan(0), stagger: checkStagger(stagger) };
}
/** A copy of prepared plans that starts `delay` milliseconds later. */
export function delayPlans(plans, delay) {
    return plans.map((plan) => ({
        ...plan,
        frames: [...plan.frames],
        transition: { ...plan.transition, delay: plan.transition.delay + delay },
    }));
}
//# sourceMappingURL=arrival.js.map