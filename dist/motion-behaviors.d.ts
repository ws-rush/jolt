import { type MotionScope } from './motion-scope.js';
import type { MotionBehaviorsOptions, MotionBehaviors } from './core/motion-behaviors.js';
export type { BehaviorStatus, BehaviorResult, BehaviorRun, MotionBehaviorsOptions, MotionBehaviors, } from './core/motion-behaviors.js';
export type BehaviorContext = import('./core/motion-behaviors.js').BehaviorContext<MotionScope>;
export type MotionBehavior = import('./core/motion-behaviors.js').MotionBehavior<MotionScope>;
/** One exclusive interaction lane, backed by native scopes and app lifecycle. */
export declare function motionBehaviors<const D extends Record<string, MotionBehavior>>(definitions: D, options?: MotionBehaviorsOptions<Extract<keyof D, string>>): MotionBehaviors<Extract<keyof D, string>>;
//# sourceMappingURL=motion-behaviors.d.ts.map