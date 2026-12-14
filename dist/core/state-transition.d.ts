import { type Spring, type Tween, type Gravity, type SpringName } from './transition.js';
export type StateCurve = SpringName | Omit<Spring, 'repeat' | 'repeatType'> | Omit<Tween, 'repeat' | 'repeatType'> | Omit<Gravity, 'repeat' | 'repeatType'>;
/** One transition for every target, or a main one with some targets set apart by name. */
export type StateTransition<T extends string = string> = StateCurve | (Exclude<StateCurve, SpringName> & (string extends T ? unknown : {
    [K in T]?: StateCurve;
}));
export declare const curveKeys: Set<string>;
export interface Timing {
    readonly main: StateCurve;
    readonly targets: ReadonlyMap<string, StateCurve>;
}
/** The transition one target plays: its own merged over the main one, or the main one. */
export declare function timingFor(timing: Timing, target: string): StateCurve;
/** A transition that only names targets keeps the fallback for everything else. */
export declare function normalize(transition: StateTransition | undefined, targets: ReadonlyMap<string, unknown>, fallback?: Timing): Timing;
//# sourceMappingURL=state-transition.d.ts.map