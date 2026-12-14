import { type Host, type WebMotion } from './context.js';
import type { CoreState } from './core.js';
import type { WebRuntime as Engine } from './runtime.js';
import { FrameScheduler } from './scheduler.js';
import type { ValuePlayer } from './value-player.js';
import { NumericValue, type WebReadableValue, type WebValueHandle } from './value.js';
/** Values, their handles and their scheduler, which the engine takes over unchanged. */
export interface ValueShare {
    scheduler: FrameScheduler;
    nodes: WeakMap<object, NumericValue>;
    values: Set<NumericValue>;
    /** Handles the engine accepts as its own playback. */
    playbacks: WeakSet<object>;
    /** Plays motion values until the engine installs its own value playback. */
    valuePlayer?: ValuePlayer;
}
/** What a value needs from its runtime, on the core or on the engine. */
export interface ValueHost {
    share: ValueShare;
    document: Document;
    report(error: unknown): void;
    assert(): void;
    reduced(): boolean;
    timeScale(): number;
}
/** The core's values, created with the first one. */
export declare function shareOf(core: CoreState, host: Host): ValueShare;
export declare const engineValues: (engine: Engine) => ValueHost;
/** Values of a runtime or scope: on the core until a feature brings the engine in. */
export declare function valueHostOf(host: Host): ValueHost;
/** Create through a runtime or scope; a scope adopts what it creates. */
export declare function valueFeature<T>(motion: WebMotion, create: (values: ValueHost, host: Host) => T, retain?: boolean): T;
/** Register a node and give its handle the scalar operations and mappings. */
export declare function valueHandle<T extends WebValueHandle>(host: ValueHost, node: NumericValue, handle: T): T & WebReadableValue;
/** Register a node under a handle that only reads it. */
export declare function register<T extends object>(host: ValueHost, node: NumericValue, handle: T): T;
//# sourceMappingURL=value-host.d.ts.map