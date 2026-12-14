const segmenter = typeof Intl !== 'undefined' && 'Segmenter' in Intl
    ? new Intl.Segmenter(undefined, { granularity: 'grapheme' })
    : undefined;
export function graphemes(text) {
    if (segmenter)
        return [...segmenter.segment(text)].map(({ segment, index }) => ({
            text: segment,
            start: index,
            end: index + segment.length,
        }));
    const pieces = [];
    let offset = 0;
    for (const character of text) {
        pieces.push({ text: character, start: offset, end: offset + character.length });
        offset += character.length;
    }
    return pieces;
}
/** Aligns both texts on their last grapheme, so the units digit stays put when the count grows. */
export function diffFromEnd(previous, next) {
    const before = graphemes(previous);
    const after = graphemes(next);
    const changes = [];
    const removed = [];
    const count = Math.max(before.length, after.length);
    for (let offset = 1; offset <= count; offset++) {
        const old = before[before.length - offset];
        const piece = after[after.length - offset];
        if (!piece)
            removed.push(old);
        else if (!old || old.text !== piece.text)
            changes.push({ next: piece, previous: old });
    }
    return { changes, removed };
}
//# sourceMappingURL=roll-diff.js.map