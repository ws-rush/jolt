import { type Track } from './track.js';
export interface ValuePart {
    readonly track: Track;
    readonly elapsed: number;
    readonly base: number;
    readonly span: number;
}
/** Compile scalar addition before any binding's mapping. The snapshot is independent of later edits. */
export declare function valueTrack(parts: readonly ValuePart[], rest: number): {
    track: Track;
    windowed: boolean;
};
export declare function sampledValueTrack(parts: readonly Pick<ValuePart, 'track' | 'elapsed'>[], value: (time: number) => number): {
    track: Track;
    windowed: boolean;
};
/**
 * How long one sampled composition can play before it needs rebuilding. A rolling
 * window repeats every four seconds; native composition avoids it entirely.
 */
export declare function compositionSpan(parts: readonly Pick<ValuePart, 'track' | 'elapsed'>[]): {
    duration: number;
    endless: boolean;
    windowed: boolean;
} | undefined;
//# sourceMappingURL=value-track.d.ts.map