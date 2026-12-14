import type { Host } from './context.js';
import type { OwnedBinding } from './interaction.js';
import type { NativeScrollBinding } from './scroll.js';
import type { NumericValue, WebBindings } from './value.js';
/** How scroll mappings play, installed by the scroll functions. */
export interface ScrollOps {
    binding(source: NumericValue, property: string): NativeScrollBinding | undefined;
    linked(source: object): boolean;
}
/** A binding on the core or the engine, which follows its channels onto the engine. */
export interface BoundValues extends OwnedBinding {
    /** Whether it still owns any of its channels. */
    some(): boolean;
    /** How the target's bound channels play. */
    path(): string | undefined;
    /** Measure the target again and prepare its playback from the current values. */
    rebuild(): void;
    /** On the core, call `changed` when playback, `stop()` or release takes a channel. */
    watch(changed: () => void): void;
}
/** Throw unless `target` is a mounted element of this runtime's document. */
export declare function checkTarget(host: Host, target: HTMLElement): HTMLElement[] | undefined;
/** Bind values to an element's base channels, on the core or on the engine. */
export declare function bindValues(host: Host, target: HTMLElement, values: WebBindings): BoundValues;
//# sourceMappingURL=bindings.d.ts.map