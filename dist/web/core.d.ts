import { type Player, type Run } from './interpreter/player.js';
import type { WebAnimation, WebRuntime } from './public.js';
import type { AnimateOptions, Keyframes, Preset, RuntimeOptions, SpringName, WebConfig } from './types.js';
import type { WebBinding } from './value.js';
import type { WebRuntime as Engine } from './runtime.js';
import type { ValueShare } from './value-host.js';
import type { ScrollOps } from './bindings.js';
/** What the full engine takes over when a feature first needs it. */
export interface CoreState {
    document: Document;
    settings: Required<WebConfig> & {
        maxKeyframes?: number;
    };
    /** Presets defined through this runtime. */
    presets: Map<string, Preset>;
    player: Player;
    /** Handles of the runs still playing on the core, which hand them to the engine. */
    handles: Map<Run, (delegate: WebAnimation) => WebAnimation>;
    /** Geometry the engine should observe once it owns these elements. */
    leases: Set<{
        target: HTMLElement;
        binding?: WebBinding;
    }>;
    /** Interactions that run without the engine, released with the runtime. */
    cleanups: Set<() => void>;
    /** Called with each target that `release()` frees. */
    releases: Set<(target: HTMLElement) => void>;
    /** Features running on the core move onto the engine once it attaches. */
    moves?: Set<(engine: Engine) => void>;
    /** Values created on the core, which the engine shares once it attaches. */
    share?: ValueShare;
    /** How scroll mappings play, once a scroll function ran on the core. */
    scrollOps?: ScrollOps;
    runtime: WebRuntime;
    /** Play on the core, as a private layer when `layer` is set. */
    play(target: unknown, animation: Keyframes | string, options: AnimateOptions | SpringName | undefined, delay?: number, layer?: string): WebAnimation;
    assert(): void;
    disposed(): boolean;
    /** Validate a call the way `animate()` would, without playing it. */
    check(target: unknown, animation: unknown, options: unknown): void;
}
/**
 * The Web core: finite playback, springs, interruption with velocity, stagger,
 * sequences and ownership, interpreted from #630 motion descriptions. A feature
 * entry attaches the full engine the first time it needs one.
 */
export declare function createCoreRuntime(document: Document, options?: RuntimeOptions): WebRuntime;
//# sourceMappingURL=core.d.ts.map