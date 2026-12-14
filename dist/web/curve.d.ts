import type { Track } from '../core/track.js';
import { type Property } from './properties.js';
export interface Point {
    time: number;
    value: number;
}
/** Expand finite repeats once; duplicate times preserve authored/loop discontinuities. */
export declare function flatten(track: Track, budget: number): Point[];
export declare const endless: (track: Track) => boolean;
/** Whole cycles an endless track needs to cover `length` ms from `time`, at least two. */
export declare const cyclesFor: (track: Track, time: number, length: number) => number;
/** The cycles of an endless track that cover `length` ms from `time`. */
export declare function span(track: Track, time: number, length: number, budget: number): Point[];
export declare function sampled(points: readonly Point[], time: number, side?: 'left' | 'right', property?: Property): number;
//# sourceMappingURL=curve.d.ts.map