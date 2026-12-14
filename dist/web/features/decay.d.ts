import { type WebDecayVelocity, type WebDecayOptions } from '../decay.js';
import type { WebRuntime } from '../runtime.js';
export declare function decay(runtime: WebRuntime, target: HTMLElement | readonly HTMLElement[], velocity: WebDecayVelocity, options?: WebDecayOptions): import("../types.js").PlaybackAnimation & {
    readonly ready: Promise<void>;
};
//# sourceMappingURL=decay.d.ts.map