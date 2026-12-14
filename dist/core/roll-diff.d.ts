export interface Grapheme {
    text: string;
    /** UTF-16 offsets, the units NSString locations and Java char indices use. */
    start: number;
    end: number;
}
export interface RollChange {
    /** The grapheme that rolls in, placed in the new text. */
    next: Grapheme;
    /** The grapheme it replaces at the same position from the end, when there is one. */
    previous: Grapheme | undefined;
}
export interface RollDiff {
    /** Positions that differ, from the last one backwards. */
    changes: RollChange[];
    /** Old graphemes to the left of the new text's first one; they roll out alone. */
    removed: Grapheme[];
}
export declare function graphemes(text: string): Grapheme[];
/** Aligns both texts on their last grapheme, so the units digit stays put when the count grows. */
export declare function diffFromEnd(previous: string, next: string): RollDiff;
//# sourceMappingURL=roll-diff.d.ts.map