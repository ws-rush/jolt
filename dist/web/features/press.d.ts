import type { Host } from '../context.js';
import { type WebPressOptions } from '../press.js';
import type { WebRuntime } from '../runtime.js';
import type { Values } from '../types.js';
/**
 * Press feedback is a private layer over the element's other motion. It plays on
 * the core until a feature brings in the full engine, then on the engine.
 */
export declare function pressOn(host: Host, target: HTMLElement, values?: Values, options?: WebPressOptions): import("../press.js").WebPress;
/** Press feedback on the engine. */
export declare const press: (runtime: WebRuntime, target: HTMLElement, values?: Values, options?: WebPressOptions) => import("../press.js").WebPress;
//# sourceMappingURL=press.d.ts.map