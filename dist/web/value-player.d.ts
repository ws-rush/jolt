import type { remainder } from './interpreter/remainder.js';
import type { WebAnimation } from './public.js';
import type { WebRuntime as Engine } from './runtime.js';
import type { MotionInputNode } from './value.js';
import type { ValueHost } from './value-host.js';
type Frames = number | readonly (number | null)[];
/** Value playback before the engine installs its own; the same calls as the engine's. */
export interface ValuePlayer {
    animateValue(runtime: unknown, target: object, frames: Frames, options?: unknown): WebAnimation;
    valueStep(runtime: unknown, target: object, frames: Frames, options?: unknown): () => WebAnimation;
    resetValue(runtime: unknown, node: MotionInputNode, layer?: string): void;
    set(target: object, value: unknown): void;
    stop(target: object, selected?: unknown): void;
    adopt(engine: Engine, rest: typeof remainder): void;
}
/**
 * Motion values in `animate()` on the core, on the interpreter's curves. The
 * engine installs its own value playback with a feature that needs it, and the
 * values playing here move to it then.
 */
export declare function createValuePlayer(host: ValueHost): ValuePlayer;
export {};
//# sourceMappingURL=value-player.d.ts.map