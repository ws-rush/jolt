import type { Track } from './track.js';
/** Opaque compiled JoltPropertySink / PropertySink instance. */
export type NativeSink = object;
export interface NativePlayer {
    control(time: number, paused: boolean): void;
    cancel(): void;
}
export interface NativePropertyDriver {
    validate(sink: NativeSink, dimensions: number): void;
    alive(sink: NativeSink): boolean;
    read(sink: NativeSink): number[];
    write(sink: NativeSink, values: readonly number[]): void;
    dispose(sink: NativeSink): void;
    play(sink: NativeSink, track: Track, samples: readonly (readonly number[])[], final: readonly number[], end: (completed: boolean) => void): NativePlayer;
}
/** Test injection; not part of the public package entry. */
export declare function setNativePropertyDriver(driver: NativePropertyDriver | undefined): void;
export declare function nativePropertyDriver(): NativePropertyDriver;
//# sourceMappingURL=native-property-driver.d.ts.map