import { type WebKeyboardState, type WebKeyboardOptions } from '../keyboard.js';
import type { WebRuntime } from '../runtime.js';
export declare function onKeyboard(runtime: WebRuntime, callback: (state: WebKeyboardState) => void): import("../keyboard.js").WebKeyboardSubscription;
export declare function followKeyboard(runtime: WebRuntime, target: HTMLElement, options?: WebKeyboardOptions): import("../keyboard.js").WebKeyboardSubscription;
//# sourceMappingURL=keyboard.d.ts.map