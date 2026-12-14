import { type WebMotionState, type WebMotionDefinitions, type WebMotionStatesOptions, type WebMotionStates } from '../motion-states.js';
import type { WebRuntime } from '../runtime.js';
export declare function motionStates<T extends Record<string, HTMLElement | null>, const S extends Record<string, WebMotionState<keyof T>>>(runtime: WebRuntime, targets: T, definitions: WebMotionDefinitions<T, S>, options?: WebMotionStatesOptions<Extract<keyof T, string>>): WebMotionStates<Extract<keyof S, string>, Extract<keyof T, string>>;
//# sourceMappingURL=states.d.ts.map