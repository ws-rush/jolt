import { type SampledCurve } from './sampling.js';
import type { CurveTable } from './curve-tables.js';
import { type Property } from './properties.js';
import type { Curve, ResolvedTransition } from './transition.js';
/** Resolved by the caller, never read from a platform or a global configuration. */
export interface CompilationSettings {
    timeScale: number;
    reducedMotion: boolean;
}
/**
 * One property animated over time. The curve is computed here and sampled,
 * so the platform plays plain keyframes and nothing runs in JavaScript per frame.
 */
export interface Track {
    readonly property: Property;
    readonly delay: number;
    /** One iteration, in milliseconds. */
    readonly duration: number;
    readonly repeat: number;
    readonly reverse: boolean;
    /** Offsets from 0 to 1 within one iteration, paired with `values`. */
    readonly times: readonly number[];
    readonly values: readonly number[];
    /** Where the property is left once the track is over. */
    readonly to: number;
    /** Milliseconds from the start until the end of the last iteration. */
    readonly end: number;
    /** When it looks done: a spring is close to its target and stays there, long before it settles. */
    readonly arrival: number;
    /** Setup diagnostics; absent on exact linear tracks and compound representations. */
    readonly sampling?: SampledCurve['sampling'];
    valueAt(elapsed: number): number;
    /** Units per second. */
    velocityAt(elapsed: number): number;
}
export interface Motion {
    duration: number;
    position(time: number): number;
    velocity(time: number): number;
    times: number[];
    values: number[];
    sampling?: SampledCurve['sampling'];
    arrival?: number;
}
/** The same inputs as `motionKey`, named so that a build and the app agree on them. */
export declare function curveTableKey(property: Property, keyframes: readonly number[], curve: Curve, velocity: number, slowdown: number): string | undefined;
type TableLookup = (property: Property, keyframes: readonly number[], curve: Curve, velocity: number, slowdown: number) => Motion | undefined;
/** Installed by `registerCurveTables`, so apps without tables carry none of this. */
export declare function useCurveTables(lookup: TableLookup): void;
/** The motion a registered table describes, with the closed form for interruptions. */
export declare function tableMotion(property: Property, keyframes: readonly number[], curve: Curve, velocity: number, slowdown: number, table: CurveTable): Motion | undefined;
/** What a build step registers so that `createTrack` skips sampling these inputs. */
export declare function sampleCurveTable(property: Property, keyframes: readonly number[], transition: ResolvedTransition, velocity: number, settings: Readonly<CompilationSettings>): CurveTable | undefined;
/** Sampling benchmarks measure the work itself, not a shared result. */
export declare function forgetSharedMotions(): void;
export declare function createTrack(property: Property, keyframes: readonly number[], transition: ResolvedTransition, velocity: number, settings: Readonly<CompilationSettings>): Track;
/** Already at its end: the engine writes the value and plays nothing. */
export declare function instantTrack(property: Property, value: number): Track;
export {};
//# sourceMappingURL=track.d.ts.map