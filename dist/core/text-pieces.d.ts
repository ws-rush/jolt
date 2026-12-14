import { type Grapheme } from './roll-diff.js';
export type TextGrouping = 'letter' | 'word';
/** A grapheme or word segment, with its position in text order. */
export interface TextPiece extends Grapheme {
    group: number;
}
/** Text effects split at most this many graphemes. */
export declare const MAX_TEXT_GRAPHEMES = 256;
/**
 * Letters are extended grapheme clusters. Words are the Unicode word segments the
 * platform reports, with spaces and punctuation as pieces of their own.
 */
export declare function textPieces(text: string, by: TextGrouping): TextPiece[];
/** Whitespace keeps its place in the order but draws nothing. */
export declare function isVisiblePiece(piece: Pick<TextPiece, 'text'>): boolean;
/** Milliseconds from the start of the effect until the piece at `index` begins. */
export declare function staggeredStart(index: number, stagger: number, delay: number): number;
//# sourceMappingURL=text-pieces.d.ts.map