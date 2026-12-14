import { View, isIOS } from '@nativescript/core';
import { getDriver } from './driver/index.js';
import { recycledListAdapter } from './reorder/list-view.js';
function collection(view) {
    const result = view;
    if (!(view instanceof View) ||
        ![
            'computeSpanCount',
            'findFirstVisibleItemIndex',
            'findLastVisibleItemIndex',
            'getViewForItemAtIndex',
            'refresh',
        ].every((key) => typeof result[key] === 'function'))
        throw new TypeError(process.env.NODE_ENV !== 'production' ? 'Expected a community CollectionView (supported: 6.1.x).' : joltErrorCode("JDCMNFE"));
    validate(result);
    return result;
}
function validate(view) {
    const spans = view.computeSpanCount();
    if (!['vertical', 'horizontal'].includes(view.orientation) ||
        view.reverseLayout ||
        !Number.isInteger(spans) ||
        spans < 1 ||
        (spans > 1 && view.orientation === 'horizontal') ||
        (view.layoutStyle && view.layoutStyle !== 'grid') ||
        (spans > 1 && view.spanSize))
        throw new TypeError(process.env.NODE_ENV !== 'production' ? 'Use a flat linear list or regular vertical grid with uniform spans and forward layout.' : joltErrorCode("JY5AO8H"));
    if (view.reorderEnabled)
        throw new TypeError(process.env.NODE_ENV !== 'production' ? 'Disable CollectionView reorderEnabled before attaching Jolt motion.' : joltErrorCode("JKZRQK7"));
}
function items(view) {
    const source = view.items;
    return Array.from({ length: source?.length ?? 0 }, (_, index) => Array.isArray(source) ? source[index] : source.getItem(index));
}
function layout(view, callback) {
    if (!view.isLoaded)
        throw new Error(process.env.NODE_ENV !== 'production' ? 'Mount CollectionView before updating its motion.' : joltErrorCode("JFE8LQA"));
    if (isIOS)
        return getDriver().after(0, () => {
            if (!view.isLoaded)
                return;
            view.nativeViewProtected.layoutIfNeeded();
            callback();
        });
    const release = getDriver().afterLayout?.(view, callback);
    if (!release)
        throw new Error(process.env.NODE_ENV !== 'production' ? 'Collection motion needs native layout boundaries.' : joltErrorCode("J1OE44Z"));
    view.requestLayout();
    return release;
}
const claims = new WeakMap();
function claim(view) {
    validate(view);
    if (!view.isLoaded || !view.nativeViewProtected)
        throw new Error(process.env.NODE_ENV !== 'production' ? 'Mount CollectionView before attaching motion.' : joltErrorCode("JROKB69"));
    if (isIOS)
        return () => { };
    let state = claims.get(view);
    if (!state) {
        const native = view.nativeViewProtected;
        const manager = native.getLayoutManager?.();
        if (!manager ||
            !manager.findFirstVisibleItemPosition ||
            manager.getOrientation() !== (view.orientation === 'horizontal' ? 0 : 1) ||
            (manager.getSpanCount?.() ?? 1) !== view.computeSpanCount())
            throw new TypeError(process.env.NODE_ENV !== 'production' ? 'Collection motion requires a matching native linear or grid layout.' : joltErrorCode("JVOUEV4"));
        state = { count: 0, animator: native.getItemAnimator(), native };
        native.setItemAnimator(null);
        claims.set(view, state);
    }
    state.count++;
    let ended = false;
    return () => {
        if (ended)
            return;
        ended = true;
        if (--state.count === 0) {
            if (state.native.getItemAnimator() === null)
                state.native.setItemAnimator(state.animator);
            if (claims.get(view) === state)
                claims.delete(view);
        }
    };
}
function reveal(view, index) {
    const target = view.getViewForItemAtIndex(index);
    const position = target?.getLocationRelativeTo(view);
    if (!target ||
        !position ||
        position.x < 0 ||
        position.x + target.getActualSize().width > view.getActualSize().width ||
        position.y < 0 ||
        position.y + target.getActualSize().height > view.getActualSize().height)
        view.scrollToIndex(index);
}
/** Ready adapter for keyed structural mutations; all application changes go through listChanges.update. */
export function collectionViewListAdapter(target) {
    const view = collection(target);
    return {
        view,
        items: () => {
            validate(view);
            return items(view);
        },
        render(next) {
            validate(view);
            view.items = [...next];
        },
        rows() {
            const data = items(view);
            const rows = [];
            const first = Math.max(0, view.findFirstVisibleItemIndex());
            const last = Math.min(data.length - 1, view.findLastVisibleItemIndex());
            for (let index = first; index <= last; index++) {
                const row = view.getViewForItemAtIndex(index);
                if (row?.isLoaded)
                    rows.push({ item: data[index], target: row });
            }
            return rows;
        },
        layout: (callback) => layout(view, callback),
        anchor(keys) {
            const index = Math.max(0, view.findFirstVisibleItemIndex()), key = keys[index];
            const native = view.nativeViewProtected;
            if (key === undefined)
                return () => { };
            const horizontal = view.orientation === 'horizontal';
            const axis = horizontal ? 'x' : 'y';
            const leading = horizontal ? 'left' : 'top';
            let inset = 0;
            if (isIOS) {
                const attributes = native.layoutAttributesForItemAtIndexPath(NSIndexPath.indexPathForItemInSection(index, 0));
                if (attributes)
                    inset =
                        attributes.frame.origin[axis] -
                            native.contentOffset[axis] -
                            native.adjustedContentInset[leading];
            }
            else {
                const manager = native.getLayoutManager(), row = manager.findViewByPosition(index);
                if (row)
                    inset = !horizontal
                        ? manager.getDecoratedTop(row) - native.getPaddingTop()
                        : native.getLayoutDirection() === 1
                            ? native.getWidth() -
                                native.getPaddingRight() -
                                manager.getDecoratedRight(row)
                            : manager.getDecoratedLeft(row) - native.getPaddingLeft();
            }
            return (next) => {
                if (!view.isLoaded || !next.length)
                    return;
                const found = next.indexOf(key), destination = found < 0 ? Math.min(index, next.length - 1) : found;
                if (isIOS) {
                    native.layoutIfNeeded();
                    const attributes = native.layoutAttributesForItemAtIndexPath(NSIndexPath.indexPathForItemInSection(destination, 0));
                    if (!attributes)
                        return;
                    const minimum = -native.adjustedContentInset[leading];
                    const extent = horizontal ? 'width' : 'height';
                    const maximum = Math.max(minimum, native.contentSize[extent] -
                        native.bounds.size[extent] +
                        native.adjustedContentInset[horizontal ? 'right' : 'bottom']);
                    const position = Math.max(minimum, Math.min(maximum, attributes.frame.origin[axis] - inset + minimum));
                    native.setContentOffsetAnimated(CGPointMake(horizontal ? position : native.contentOffset.x, horizontal ? native.contentOffset.y : position), false);
                }
                else
                    native
                        .getLayoutManager()
                        .scrollToPositionWithOffset(destination, Math.round(inset));
            };
        },
        observeRecycling(recycle) {
            const reset = (event) => {
                const row = event.view;
                // A framework may wrap the template in a retained ContentView.
                for (let current = row; current && current !== view; current = current.parent instanceof View ? current.parent : undefined)
                    recycle(current);
            };
            for (const name of ['itemLoading', 'itemRecycling', 'itemDisposing'])
                view.on(name, reset);
            return () => {
                for (const name of ['itemLoading', 'itemRecycling', 'itemDisposing'])
                    view.off(name, reset);
            };
        },
        claim: () => claim(view),
    };
}
/** Uses the existing native reorder session; Android keeps the list inside a ReorderSurface. */
export function collectionViewReorderAdapter(target) {
    const view = collection(target);
    return recycledListAdapter(view, {
        collection: true,
        geometry: () => ({
            horizontal: view.orientation === 'horizontal',
            grid: view.computeSpanCount() > 1,
        }),
        validate: () => validate(view),
        reveal: (index) => reveal(view, index),
        claim: () => claim(view),
    });
}
import { errorCode as joltErrorCode } from './core/error-code.js'
//# sourceMappingURL=collection-view.js.map