export function headerGeometry(expanded, minimum, section, rowHeight, parallax, divider = 0, titleFade = [0, 0.7], toolbarFade = [0.55, 0.95]) {
    if (![expanded, minimum, section, rowHeight, parallax, divider].every(Number.isFinite) ||
        divider < 0 ||
        minimum <= 0 ||
        expanded <= minimum ||
        section < 0 ||
        rowHeight <= 0 ||
        parallax < 0 ||
        parallax > expanded - minimum)
        throw new RangeError(process.env.NODE_ENV !== 'production' ? 'scrollHeader needs expanded > minimum > 0, a positive rowHeight, and parallax within the collapse range.' : joltErrorCode("JVFU14O"));
    for (const interval of [titleFade, toolbarFade]) {
        if (!Array.isArray(interval) ||
            interval.length !== 2 ||
            !interval.every(Number.isFinite) ||
            interval[0] < 0 ||
            interval[1] > 1 ||
            interval[0] >= interval[1])
            throw new RangeError(process.env.NODE_ENV !== 'production' ? 'Fade intervals must increase within [0, 1].' : joltErrorCode("JDLHBKK"));
    }
    return {
        divider,
        handoff: (toolbarFade[0] + toolbarFade[1]) / 2,
        // Transfer while both titles are visible; alpha zero removes a UIView
        // from VoiceOver before an accessibility flag alone can preserve its focus.
        focusHandoff: titleFade[1] > toolbarFade[0]
            ? (toolbarFade[0] + Math.min(titleFade[1], toolbarFade[1])) / 2
            : (toolbarFade[0] + toolbarFade[1]) / 2,
        titleFade: [...titleFade],
        toolbarFade: [...toolbarFade],
        expanded,
        minimum,
        section,
        rowHeight,
        parallax,
        range: expanded - minimum,
        spacer: expanded + section,
    };
}
/**
 * What the scroll offset drives, as clamped linear maps from offset to value: the
 * header and section translation, the artwork parallax and the two title opacities.
 */
export function headerTracks(geometry) {
    const { range, titleFade, toolbarFade } = geometry;
    return {
        translate: { input: [0, range], output: [0, -range] },
        artwork: { input: [0, range], output: [0, geometry.parallax] },
        title: { input: [titleFade[0] * range, titleFade[1] * range], output: [1, 0] },
        toolbar: { input: [toolbarFade[0] * range, toolbarFade[1] * range], output: [0, 1] },
    };
}
/** Keep collapsed rows relative to the pinned edge; keep expanded content in place. */
export function resizedOffset(offset, before, after) {
    if (offset <= 0)
        return 0;
    // Growing the compact title/section must not cover the previously visible row.
    // Its position relative to the pinned bottom is range + row position - offset.
    const delta = offset >= before.range ? after.range - before.range : after.spacer - before.spacer;
    return Math.max(0, offset + delta);
}
export function restoredOffset(offset, before, after, previousIndex, nextIndex) {
    if (offset <= 0)
        return 0;
    return Math.max(0, offset +
        after.spacer -
        before.spacer +
        (nextIndex - previousIndex) * (after.rowHeight + after.divider));
}
import { errorCode as joltErrorCode } from './error-code.js'
//# sourceMappingURL=scroll-header.js.map