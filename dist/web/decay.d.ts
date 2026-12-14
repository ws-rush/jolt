import type { Plan } from './plan.js';
export interface WebDecayVelocity {
    x?: number;
    y?: number;
}
export interface WebDecayOptions {
    friction?: number;
    snap?: readonly number[] | {
        x?: readonly number[];
        y?: readonly number[];
    };
}
export declare function decayPlans(velocity: WebDecayVelocity, options?: WebDecayOptions): Plan[];
//# sourceMappingURL=decay.d.ts.map