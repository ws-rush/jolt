import type { WebMotion } from '../context.js';
import type { WebMotionBehavior, MotionBehaviorsOptions, MotionBehaviors } from '../behaviors.js';
export declare function motionBehaviors<const D extends Record<string, WebMotionBehavior>>(motion: WebMotion, definitions: D, options?: MotionBehaviorsOptions<Extract<keyof D, string>>): MotionBehaviors<Extract<keyof D, string>>;
//# sourceMappingURL=behaviors.d.ts.map