import type { DerivedValue } from './motion-value.js';
import type { PlaybackAnimation } from './playback.js';
import { type Transition, type SpringName } from './transition.js';
import { type NativeSink } from './native-property-driver.js';
export interface NativePropertyDefinition<T> {
    /** Namespaced identity, e.g. 'acme.chart/reveal'. One registration per name. */
    readonly name: string;
    readonly units: readonly string[];
    readonly platforms: readonly ('ios' | 'android')[];
    /** Spatial properties jump to their destination under reduced motion. */
    readonly spatial?: boolean;
    encode(value: T): readonly number[];
    decode(value: readonly number[]): T;
    /** Called once per sampled keyframe in JS, never per native frame. */
    interpolate?(from: T, to: T, fraction: number): T;
    validate?(value: T): void;
    /** Must return a compiled native sink, not a JavaScript implementation of its methods. */
    create(target: object): NativeSink;
}
export interface NativeProperty<T> {
    readonly name: string;
    get(): T;
    set(value: T): void;
    animate(to: T, options?: Transition | SpringName): PlaybackAnimation;
    /** Sample a pure mapping at setup/boundaries, then write the property entirely in native code. */
    bind(value: DerivedValue, map: (value: number) => T): () => void;
    stop(): void;
    /** Release this owner's native resources. Call before destroying the SDK target. */
    dispose(): void;
}
/** Optional plugin registry. No SDK is loaded until its adapter creates a target. */
export declare function registerNativeProperty<T>(definition: NativePropertyDefinition<T>): (target: object) => NativeProperty<T>;
/** Internal factory for per-target schemas; identity still shares the registry ownership map. */
export declare function nativePropertyTarget<T>(target: object, definition: NativePropertyDefinition<T>): NativeProperty<T>;
export type NativeGroupValues<P extends Record<string, NativeProperty<any>>> = {
    [K in keyof P]: ReturnType<P[K]['get']>;
};
export interface NativePropertyGroup<P extends Record<string, NativeProperty<any>>> {
    readonly disposed: boolean;
    readonly suspended: boolean;
    get(): NativeGroupValues<P>;
    set(values: NativeGroupValues<P>): void;
    animate(values: NativeGroupValues<P>, options?: Transition | SpringName): PlaybackAnimation;
    stop(): void;
    suspend(): void;
    resume(): void;
    /** Stops this group's work; borrowed member adapters remain owned by the caller. */
    dispose(): void;
}
/** Replacing any member cancels the whole running group, leaving unrelated channels alone. */
export declare function propertyGroup<const P extends Record<string, NativeProperty<any>>>(properties: P): NativePropertyGroup<P>;
/** Reusable conformance checks for setup/command behavior; frame/lifecycle checks require a native app. */
export declare function checkNativeProperty<T>(property: NativeProperty<T>, value: T): T;
//# sourceMappingURL=native-property.d.ts.map