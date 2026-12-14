export interface ScrollHeaderGeometry {
    expanded: number;
    minimum: number;
    section: number;
    range: number;
    spacer: number;
    rowHeight: number;
    parallax: number;
    divider: number;
    handoff: number;
    focusHandoff: number;
    titleFade: readonly [number, number];
    toolbarFade: readonly [number, number];
}
export declare function headerGeometry(expanded: number, minimum: number, section: number, rowHeight: number, parallax: number, divider?: number, titleFade?: readonly [number, number], toolbarFade?: readonly [number, number]): ScrollHeaderGeometry;
export interface HeaderTrack {
    input: readonly [number, number];
    output: readonly [number, number];
}
/**
 * What the scroll offset drives, as clamped linear maps from offset to value: the
 * header and section translation, the artwork parallax and the two title opacities.
 */
export declare function headerTracks(geometry: ScrollHeaderGeometry): {
    translate: HeaderTrack;
    artwork: HeaderTrack;
    title: HeaderTrack;
    toolbar: HeaderTrack;
};
/** Keep collapsed rows relative to the pinned edge; keep expanded content in place. */
export declare function resizedOffset(offset: number, before: ScrollHeaderGeometry, after: ScrollHeaderGeometry): number;
export declare function restoredOffset(offset: number, before: ScrollHeaderGeometry, after: ScrollHeaderGeometry, previousIndex: number, nextIndex: number): number;
//# sourceMappingURL=scroll-header.d.ts.map