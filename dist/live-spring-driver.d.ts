import type { ScalarInstruction } from './core/scalar-program.js';
import { type View } from '@nativescript/core';
import type { NumericProperty } from './properties.js';
import { type LiveEdge } from './live-paint.js';
export interface LiveMapping {
    input: readonly number[];
    output: readonly number[];
    clamp: boolean;
    /** Final mapping only: premultiplied OKLab, packed unsigned ARGB output. */
    color?: boolean;
}
export type LiveProperty = NumericProperty | LiveEdge | 'backgroundColor' | 'borderColor' | 'color' | 'borderRadius' | 'borderWidth';
export interface LiveSpringPhysics {
    stiffness: number;
    damping: number;
    mass: number;
    restDelta: number;
    restSpeed: number;
}
export interface LiveInput {
    value: number;
    running: boolean;
    elapsed: number;
    duration: number;
    delay: number;
    repeat: number;
    reverse: boolean;
    to: number;
    times: readonly number[];
    values: readonly number[];
}
export interface LiveBinding {
    value(): number;
    layers(inputs: readonly LiveInput[]): void;
    cancel(): void;
}
export interface LiveNode {
    compute?(sources: readonly LiveNode[], program: readonly ScalarInstruction[]): void;
    position(): number;
    velocity(): number;
    moving(): boolean;
    follow(source: LiveNode, maps: readonly LiveMapping[]): void;
    update(input: LiveInput): void;
    /** Several sampled inputs over a rest value, each on its own clock, summed natively. */
    inputs(rest: number, inputs: readonly LiveInput[]): void;
    reduced(value: boolean): void;
    paused(value: boolean): void;
    /** Drops the velocity where the node is. Absent on a binary built before it existed. */
    rest?(): void;
    bind(view: View, property: LiveProperty, maps: readonly LiveMapping[]): LiveBinding;
    dispose(): void;
}
export interface LiveSpringDriver {
    create(initial: number, physics: LiveSpringPhysics, reduced: boolean): LiveNode;
    sync(view: View): void;
}
export declare function setLiveSpringDriver(driver: LiveSpringDriver | undefined): void;
export declare function liveSpringDriver(): LiveSpringDriver;
/** Native composition is optional: an app binary without the classes keeps sampled playback. */
export declare function liveComposition(): LiveSpringDriver | undefined;
export declare const stillPhysics: LiveSpringPhysics;
/** Registers a native view whose live bindings must be reapplied when its layout changes. */
export declare function retainBound(native: object): () => void;
export declare function syncLiveSprings(view: View): void;
/** Validate every loaded native target before bind() replaces any existing owner. */
export declare function validateLivePaintRuntime(view: View, property: string): void;
/** Internal native input connection; never exposes handles through the public value API. */
export declare function nativeLiveNode(node: LiveNode): org.rafaelaugusto.jolt.LiveSpring | JoltLiveSpring;
//# sourceMappingURL=live-spring-driver.d.ts.map