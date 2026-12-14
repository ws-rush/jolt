import { ListView, ScrollView, View } from '@nativescript/core';
/** Core lists, Core ScrollView and regular community CollectionView layouts use the same native port. */
export function scrollHandoff(view, options = {}) {
    if (!(view instanceof View))
        throw new TypeError(process.env.NODE_ENV !== 'production' ? 'Scroll handoff needs a native view.' : joltErrorCode("JNLRM56"));
    const axis = options.axis ??
        (view instanceof ScrollView && view.orientation === 'horizontal' ? 'x' : 'y');
    if (!['x', 'y'].includes(axis))
        throw new TypeError(process.env.NODE_ENV !== 'production' ? 'Scroll handoff axis must be x or y.' : joltErrorCode("J6X5J7P"));
    if (view instanceof ScrollView &&
        (view.orientation === 'horizontal') !== (axis === 'x'))
        throw new TypeError(process.env.NODE_ENV !== 'production' ? 'Scroll handoff axis must match its ScrollView.' : joltErrorCode("J8YRMZP"));
    if (view instanceof ListView && axis !== 'y')
        throw new TypeError(process.env.NODE_ENV !== 'production' ? 'Core ListView is vertical.' : joltErrorCode("JDR543X"));
    const plugin = view;
    if (plugin.computeSpanCount) {
        const spans = plugin.computeSpanCount();
        if (!Number.isInteger(spans) ||
            spans < 1 ||
            (spans > 1 && (axis !== 'y' || plugin.spanSize)) ||
            plugin.reverseLayout ||
            (plugin.orientation === 'horizontal') !== (axis === 'x') ||
            plugin.layoutStyle !== 'grid')
            throw new TypeError(process.env.NODE_ENV !== 'production' ? 'CollectionView handoff needs a matching forward linear or regular vertical grid layout.' : joltErrorCode("JP4T06I"));
    }
    // Custom/plugin native widget validation occurs on attachment, after native creation.
    return Object.freeze({ view, axis });
}
export function handoffSource(source) {
    if (!source)
        return undefined;
    if (source instanceof ScrollView)
        return scrollHandoff(source);
    if (!(source.view instanceof View) || !['x', 'y'].includes(source.axis))
        throw new TypeError(process.env.NODE_ENV !== 'production' ? 'Provide a ScrollView or a scrollHandoff adapter.' : joltErrorCode("JGMPGH9"));
    return scrollHandoff(source.view, { axis: source.axis });
}
import { errorCode as joltErrorCode } from './core/error-code.js'
//# sourceMappingURL=scroll-handoff.js.map