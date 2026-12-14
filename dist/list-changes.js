import { nativeListEffects } from './list-changes-effects.js';
import { adapterListChanges } from './list-adapter.js';
import { captureListFocus, listFocusAfterMotion } from './list-focus.js';
import { Application, ListView, isIOS, } from '@nativescript/core';
import { createListChanges, } from './core/list-changes.js';
import { prepareAnimation, toView } from './animate.js';
import { getDriver } from './driver/index.js';
import { requireExitCapture } from './layout-exit.js';
import { onReducedMotion, reducedMotion } from './config.js';
import { layoutExit } from './core/layout-exit.js';
import { springs } from './transition.js';
const owners = new WeakMap();
/** Flat Core ListView with fixed or measured rows. All data commits must go through update(). */
export function listChanges(target, options) {
    const list = toView(target);
    if (options.adapter)
        return adapterListChanges(list, options, options.adapter);
    if (!(list instanceof ListView) ||
        list.sectioned ||
        list.stickyHeader ||
        list.showSearch)
        throw new TypeError(process.env.NODE_ENV !== 'production' ? 'listChanges supports flat Core ListView without built-in headers or search.' : joltErrorCode("JSOCVO4"));
    if (owners.has(list))
        throw new Error(process.env.NODE_ENV !== 'production' ? 'This ListView already has a listChanges controller.' : joltErrorCode("J1U1BCQ"));
    if (options.rowHeight !== undefined) {
        if (options.rowHeight !== 'auto' &&
            (!Number.isFinite(options.rowHeight) || options.rowHeight <= 0))
            throw new RangeError(process.env.NODE_ENV !== 'production' ? 'listChanges needs auto or a positive ListView rowHeight in DIPs.' : joltErrorCode("J76IMFU"));
        list.rowHeight = options.rowHeight;
    }
    const transition = typeof options.move === 'string'
        ? springs[options.move]
        : (options.move ?? springs.snappy);
    if (!transition)
        throw new TypeError(process.env.NODE_ENV !== 'production' ? 'Unknown list move spring.' : joltErrorCode("JTCN881"));
    prepareAnimation(list, { x: [0, 1], y: [0, 1], opacity: [0, 1] }, transition);
    const exit = layoutExit(options.exit);
    if (exit && !reducedMotion())
        requireExitCapture();
    const data = () => {
        const items = list.items;
        return Array.from({ length: items?.length ?? 0 }, (_, i) => Array.isArray(items) ? items[i] : items.getItem(i));
    };
    const rowTargets = new WeakMap();
    const rows = () => {
        const current = data(), keys = new Map(current.map((item) => [item, options.key(item)])), result = [];
        list.eachChildView((view) => {
            if (!view.isLoaded || !view.nativeViewProtected)
                return true;
            // Core wraps Label/Proxy/margin templates in a native StackLayout.
            let keyed = keys.has(view.bindingContext) ? view : undefined;
            if (!keyed)
                view.eachChildView((child) => {
                    if (keys.has(child.bindingContext)) {
                        keyed = child;
                        return false;
                    }
                    return true;
                });
            if (!keyed)
                return true;
            const key = keys.get(keyed.bindingContext);
            rowTargets.set(keyed, view);
            const native = view.nativeViewProtected, host = list.nativeViewProtected;
            let x, y;
            if (isIOS) {
                const layer = native.layer.presentationLayer() ?? native.layer;
                const point = layer.convertPointToLayer(CGPointMake(0, 0), host.layer.presentationLayer() ?? host.layer);
                // UIScrollView's layer coordinates include its nonzero bounds origin.
                // Normalize to the viewport before visibility filtering and FLIP deltas.
                const origin = (host.layer.presentationLayer() ?? host.layer).bounds.origin;
                x = point.x - origin.x;
                y = point.y - origin.y;
            }
            else {
                const origin = Array.create('int', 2), local = Array.create('int', 2), density = native.getResources().getDisplayMetrics().density;
                host.getLocationOnScreen(origin);
                native.getLocationOnScreen(local);
                x = (local[0] - origin[0]) / density;
                y = (local[1] - origin[1]) / density;
            }
            const height = view.getActualSize().height, viewport = list.getActualSize().height;
            if (height > 0 && y + height > 0 && y < viewport)
                result.push({ key, target: view, x, y });
            return true;
        });
        if (new Set(result.map((row) => row.key)).size !== result.length)
            throw new Error(process.env.NODE_ENV !== 'production' ? 'Realized ListView keys must be unique.' : joltErrorCode("JCD2THT"));
        return result;
    };
    let restoreFocus;
    const focusAfterMotion = listFocusAfterMotion(list, rows);
    const layout = (callback) => {
        if (!list.isLoaded) {
            void Promise.resolve().then(callback);
            return () => { };
        }
        const complete = () => {
            const focus = restoreFocus;
            restoreFocus = undefined;
            focus?.();
            callback();
        };
        // UITableView commits/reuses cells independently of NativeScript View.layout.
        // A main-loop boundary plus layoutIfNeeded covers reload and anchor relocation.
        if (isIOS)
            return getDriver().after(0, () => {
                if (!list.isLoaded)
                    return;
                list.nativeViewProtected.layoutIfNeeded();
                complete();
            });
        const release = getDriver().afterLayout?.(list, () => {
            complete();
        });
        if (!release)
            throw new Error(process.env.NODE_ENV !== 'production' ? 'The native driver must support layout boundaries.' : joltErrorCode("J9SPHGZ"));
        list.requestLayout();
        return release;
    };
    let result;
    result = createListChanges(options, {
        items: data,
        rows,
        layout,
        reduced: reducedMotion,
        captureFocus: isIOS ? () => focusAfterMotion.capture() : undefined,
        render(items) {
            list.items = [...items];
        },
        anchor(keys) {
            if (!list.isLoaded || !keys.length)
                return () => { };
            restoreFocus = undefined;
            const focus = captureListFocus(list, rows());
            const native = list.nativeViewProtected;
            const visible = [];
            if (isIOS) {
                const top = native.contentOffset.y + native.adjustedContentInset.top;
                const paths = native.indexPathsForVisibleRows;
                for (let i = 0; i < (paths?.count ?? 0); i++) {
                    const path = paths.objectAtIndex(i), rect = native.rectForRowAtIndexPath(path);
                    if (rect.origin.y + rect.size.height > top && keys[path.row] !== undefined)
                        visible.push({
                            key: keys[path.row],
                            index: path.row,
                            local: top - rect.origin.y,
                        });
                }
                visible.sort((a, b) => a.index - b.index);
            }
            else {
                const first = native.getFirstVisiblePosition(), density = native.getResources().getDisplayMetrics().density;
                for (let i = 0; i < native.getChildCount(); i++) {
                    const index = first + i, child = native.getChildAt(i);
                    if (child && keys[index] !== undefined)
                        visible.push({
                            key: keys[index],
                            index,
                            local: (native.getPaddingTop() - child.getTop()) / density,
                        });
                }
            }
            if (!visible.length)
                return () => { };
            return (next) => {
                if (!list.isLoaded || !next.length)
                    return;
                restoreFocus = () => {
                    if (!isIOS || !focus.accessibility)
                        focus(rows());
                };
                const positions = new Map(next.map((key, index) => [key, index]));
                const anchor = visible.find((row) => positions.has(row.key)) ?? visible[0];
                const local = anchor.local, destination = positions.get(anchor.key) ?? Math.min(anchor.index, next.length - 1);
                if (isIOS) {
                    native.layoutIfNeeded();
                    const path = NSIndexPath.indexPathForRowInSection(destination, 0);
                    if (!native.cellForRowAtIndexPath(path)) {
                        native.scrollToRowAtIndexPathAtScrollPositionAnimated(path, 1 /* UITableViewScrollPositionTop */, false);
                        native.layoutIfNeeded();
                    }
                    const start = native.rectForRowAtIndexPath(path).origin.y;
                    const minimum = -native.adjustedContentInset.top;
                    const maximum = Math.max(-native.adjustedContentInset.top, native.contentSize.height -
                        native.bounds.size.height +
                        native.adjustedContentInset.bottom);
                    native.setContentOffsetAnimated(CGPointMake(native.contentOffset.x, Math.min(maximum, Math.max(minimum, start + local + minimum))), false);
                }
                else {
                    const density = native.getResources().getDisplayMetrics().density;
                    native.setSelectionFromTop(destination, Math.round(-local * density));
                }
            };
        },
        ...nativeListEffects(transition),
        observe(events) {
            const recycled = (event) => {
                const { view } = event;
                if (view)
                    events.recycle(rowTargets.get(view) ?? view);
            };
            const preference = onReducedMotion((value) => {
                if (value)
                    events.stop();
            });
            list.on(ListView.itemLoadingEvent, recycled);
            list.on('unloaded', events.dispose);
            Application.on(Application.suspendEvent, events.stop);
            return () => {
                restoreFocus = undefined;
                focusAfterMotion.dispose();
                preference();
                list.off(ListView.itemLoadingEvent, recycled);
                list.off('unloaded', events.dispose);
                Application.off(Application.suspendEvent, events.stop);
                if (owners.get(list) === result)
                    owners.delete(list);
            };
        },
    });
    owners.set(list, result);
    return result;
}
import { errorCode as joltErrorCode } from './core/error-code.js'
//# sourceMappingURL=list-changes.js.map