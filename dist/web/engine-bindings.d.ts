import type { OwnedBinding } from './interaction.js';
import type { WebRuntime } from './runtime.js';
import type { WebBindings } from './value.js';
/**
 * Bind values on the engine, to base channels or to a private layer's transform
 * and opacity. Only bundles with values carry it.
 */
export declare function bindOnEngine(runtime: WebRuntime, target: HTMLElement, values: WebBindings, layer?: string): OwnedBinding;
/** Measure a surface again and prepare its playback from the current state. */
export declare function rebuildOnEngine(runtime: WebRuntime, target: HTMLElement): void;
//# sourceMappingURL=engine-bindings.d.ts.map