/** TextKit lays out the complete string before any glyphs are separated. */
type Insets = {
    top: number;
    left: number;
    bottom: number;
    right: number;
};
type NativeLabel = UILabel & {
    padding?: Insets;
    borderThickness?: Insets;
};
/** The characters one piece draws, as UTF-16 offsets into the label text. */
export interface TextPiece {
    text: string;
    location: number;
    length: number;
}
/** Ligatures and composed characters may share glyphs. Never draw a shared glyph twice. */
export declare function mergeGlyphRanges(ranges: readonly NSRange[]): NSRange[];
export declare function textLayer(native: NativeLabel, by: 'letter' | 'word'): {
    text: string;
    layer: undefined;
    pieces: TextPiece[];
} | {
    text: string;
    layer: CALayer;
    pieces: TextPiece[];
} | undefined;
export {};
//# sourceMappingURL=text-layout.d.ts.map