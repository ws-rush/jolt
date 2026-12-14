import { type WebMotion } from '../context.js';
import type { WebPressOptions, WebPress } from '../press.js';
import type { Values } from '../types.js';
/**
 * Feedback while a pointer or key holds the target. It runs on the core and
 * continues on the full engine once a feature brings it in.
 */
export declare function press(motion: WebMotion, target: HTMLElement, values?: Values, options?: WebPressOptions): WebPress;
//# sourceMappingURL=press.d.ts.map