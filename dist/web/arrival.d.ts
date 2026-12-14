import { type Plan } from './plan.js';
import type { AnimateOptions, Keyframes, Preset, SpringName } from './types.js';
/** One target's plans before stagger, and the stagger for the targets that enter together. */
export declare function prepareArrival(animation: Keyframes | string, options: AnimateOptions | SpringName | undefined, presets: ReadonlyMap<string, Preset>): {
    plans: Plan[];
    stagger: number | import("./types.js").Stagger | undefined;
};
/** A copy of prepared plans that starts `delay` milliseconds later. */
export declare function delayPlans(plans: readonly Plan[], delay: number): Plan[];
//# sourceMappingURL=arrival.d.ts.map