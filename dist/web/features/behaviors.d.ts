import { type MotionBehaviorsOptions, type MotionBehaviors } from '../../core/motion-behaviors.js';
import type { WebMotionBehavior } from '../behaviors.js';
import type { WebRuntime } from '../runtime.js';
export declare function motionBehaviors<const D extends Record<string, WebMotionBehavior>>(runtime: WebRuntime, definitions: D, options?: MotionBehaviorsOptions<Extract<keyof D, string>>): MotionBehaviors<Extract<keyof D, string>>;
//# sourceMappingURL=behaviors.d.ts.map