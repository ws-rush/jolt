import { nativeGestureEndpoints } from '../gesture-relations-native.js';
import { ListView, isIOS, } from '@nativescript/core';
import { sheetActions as viewActions } from '../bottom-sheet/native.js';
import { ReorderHandle } from './handle.js';
import { ReorderSurface } from './surface.js';
import { nativeProbe } from '../native-probe.js';
/** Flat Core ListView only. Sectioned lists and plugin collection views need another adapter. */
export function coreListAdapter(list) {
    if (!(list instanceof ListView))
        throw new TypeError(process.env.NODE_ENV !== 'production' ? 'Expected a Core ListView.' : joltErrorCode("JQJA79O"));
    return recycledListAdapter(list, {
        validate() {
            if (list.sectioned || list.stickyHeader || list.showSearch)
                throw new TypeError(process.env.NODE_ENV !== 'production' ? 'Reorder supports flat Core lists without built-in headers or search.' : joltErrorCode("JDVT1PU"));
        },
    });
}
export function recycledListAdapter(list, port) {
    const validate = () => port.validate();
    validate();
    return {
        view: list,
        items() {
            validate();
            const source = list.items;
            return Array.from({ length: source?.length ?? 0 }, (_, index) => Array.isArray(source) ? source[index] : source.getItem(index));
        },
        subscribe(changed) {
            let source;
            const replaced = () => {
                source?.off?.('change', changed);
                source = list.items;
                source?.on?.('change', changed);
                changed();
            };
            list.on('itemsChange', replaced);
            replaced();
            return () => {
                list.off('itemsChange', replaced);
                source?.off?.('change', changed);
            };
        },
        attach(config) {
            validate();
            const options = JSON.stringify({
                ...port.geometry?.(),
                longPress: config.longPress,
                edgeSize: config.edgeSize,
                edgeSpeed: config.edgeSpeed,
                reducedMotion: config.reducedMotion,
                handles: config.handle !== undefined,
            });
            let draggedKey;
            const event = (state, index, toIndex) => {
                if (state === 1) {
                    config.event({ type: 'start', index });
                    draggedKey = config.keyAt(index);
                }
                else if (state === 2) {
                    const key = draggedKey;
                    draggedKey = undefined;
                    config.event({ type: 'commit', index, toIndex });
                    if (key !== undefined)
                        focusKey(key, false);
                }
                else {
                    draggedKey = undefined;
                    config.event({ type: 'cancel', geometryChanged: toIndex === 1 });
                }
            };
            let native;
            const releaseOwnership = port.claim?.() ?? (() => { });
            try {
                if (isIOS) {
                    if (typeof JoltReorderSession === 'undefined')
                        throw new Error(process.env.NODE_ENV !== 'production' ? 'Rebuild the native app to use reorder().' : joltErrorCode("J4DDJUT"));
                    if (port.collection && !JoltReorderSession.supportsCollections?.())
                        throw new Error(process.env.NODE_ENV !== 'production' ? 'Rebuild the native app to use CollectionView reorder.' : joltErrorCode("J5I64KP"));
                    native = JoltReorderSession.attachOptionsOnState(list.nativeViewProtected, options, event);
                }
                else {
                    if (!(list.parent instanceof ReorderSurface) ||
                        list.parent.getChildrenCount() !== 1)
                        throw new TypeError(process.env.NODE_ENV !== 'production' ? 'On Android, make the list the only child of a ReorderSurface.' : joltErrorCode("JC6XDHV"));
                    if (typeof org.rafaelaugusto.jolt.ReorderSession === 'undefined')
                        throw new Error(process.env.NODE_ENV !== 'production' ? 'Rebuild the native app to use reorder().' : joltErrorCode("J4DDJUT"));
                    if (port.collection &&
                        !nativeProbe(() => org.rafaelaugusto.jolt.ReorderSession.supportsCollections()))
                        throw new Error(process.env.NODE_ENV !== 'production' ? 'Rebuild the native app to use CollectionView reorder.' : joltErrorCode("J5I64KP"));
                    native = new org.rafaelaugusto.jolt.ReorderSession(list.parent.nativeViewProtected, list.nativeViewProtected, options, new org.rafaelaugusto.jolt.ReorderSession.Listener({ onState: event }));
                }
            }
            catch (error) {
                releaseOwnership();
                throw error;
            }
            const rows = new Map();
            let ended = false;
            let focusTimer;
            function moveRow(row, direction, accessible) {
                const key = config.move(row.index, direction);
                if (key !== undefined)
                    focusKey(key, accessible);
            }
            function reveal(index) {
                if (port.reveal) {
                    port.reveal(index);
                    return;
                }
                // Run once after the app commits and Core rebinds. Estimated iOS heights
                // can move the dropped row outside the viewport during reloadData.
                if (isIOS) {
                    const table = list.nativeViewProtected;
                    table.layoutIfNeeded();
                    const path = NSIndexPath.indexPathForRowInSection(index, 0);
                    const rect = table.rectForRowAtIndexPath(path);
                    const top = table.bounds.origin.y + table.adjustedContentInset.top;
                    const bottom = table.bounds.origin.y +
                        table.bounds.size.height -
                        table.adjustedContentInset.bottom;
                    // Keep the target away from an edge while UIKit resolves estimated heights.
                    if (rect.origin.y < top || rect.origin.y + rect.size.height > bottom)
                        table.scrollToRowAtIndexPathAtScrollPositionAnimated(path, 2, false);
                }
                else {
                    const table = list.nativeViewProtected;
                    const cell = table.getChildAt(index - table.getFirstVisiblePosition());
                    if (!cell)
                        list.scrollToIndex(index);
                    else {
                        const top = cell.getTop() - table.getPaddingTop();
                        const bottom = cell.getBottom() - table.getHeight() + table.getPaddingBottom();
                        if (top < 0)
                            table.scrollListBy(top);
                        else if (bottom > 0)
                            table.scrollListBy(bottom);
                    }
                }
            }
            function focusKey(key, accessible) {
                if (ended)
                    return;
                if (focusTimer !== undefined)
                    clearTimeout(focusTimer);
                let attempts = 0;
                const focus = () => {
                    focusTimer = undefined;
                    if (ended)
                        return;
                    const index = config.indexOf(key);
                    if (index < 0)
                        return;
                    reveal(index);
                    const target = [...rows.values()].find((entry) => entry.index === index && entry.handle?.isLoaded);
                    if (target?.handle && list.isItemAtIndexVisible(index)) {
                        target.handle.focus();
                        if (accessible)
                            target.handle.accessibilityScreenChanged();
                    }
                    else if (attempts++ < 4) {
                        focusTimer = setTimeout(focus, 30);
                    }
                };
                // Core lays out recycled rows after Vue flushes its new items.
                focusTimer = setTimeout(focus, 30);
            }
            function loaded(data) {
                const args = data;
                if (!args.view || ended)
                    return;
                const view = args.view;
                if (view.nativeViewProtected)
                    native.recycle?.(view.nativeViewProtected);
                let row = rows.get(view);
                if (!row) {
                    row = { index: args.index, release() { } };
                    rows.set(view, row);
                }
                row.index = args.index;
                if (row.timer !== undefined)
                    clearTimeout(row.timer);
                const current = row;
                // Vue/Core finishes binding and creating native children after itemLoading.
                row.timer = setTimeout(() => {
                    current.timer = undefined;
                    if (ended)
                        return;
                    const handle = typeof config.handle === 'function'
                        ? config.handle(view)
                        : typeof config.handle === 'string'
                            ? view.getViewById(config.handle)
                            : view;
                    if (!handle?.nativeViewProtected)
                        return;
                    if (current.handle !== handle) {
                        current.release();
                        current.handle = handle;
                        const releaseActions = viewActions(handle, [
                            {
                                label: config.accessibility.moveUp,
                                run: () => moveRow(current, -1, true),
                            },
                            {
                                label: config.accessibility.moveDown,
                                run: () => moveRow(current, 1, true),
                            },
                        ]);
                        let releaseKeys = () => { };
                        if (handle instanceof ReorderHandle) {
                            const move = (direction) => moveRow(current, direction < 0 ? -1 : 1, false);
                            if (isIOS) {
                                const button = handle.nativeViewProtected;
                                button.onMove = move;
                                releaseKeys = () => {
                                    button.onMove = null;
                                };
                            }
                            else {
                                const button = handle.nativeViewProtected;
                                button.setMoveListener(new org.rafaelaugusto.jolt.ReorderHandle.MoveListener({ move }));
                                releaseKeys = () => button.setMoveListener(null);
                            }
                        }
                        current.release = () => {
                            releaseKeys();
                            releaseActions();
                        };
                    }
                    native.registerHandle(handle.nativeViewProtected);
                }, 0);
            }
            const peers = nativeGestureEndpoints((kind) => native.recognizer(kind));
            const recycled = (event) => {
                const view = event.view;
                if (!view)
                    return;
                if (view.nativeViewProtected)
                    native.recycle?.(view.nativeViewProtected);
                const row = rows.get(view);
                if (row?.timer !== undefined)
                    clearTimeout(row.timer);
                row?.release();
                rows.delete(view);
            };
            const driver = {
                endpoint: (kind = 'longPress') => peers.endpoint(kind),
                cancel: () => native.cancel(),
                setEnabled: (value) => native.setEnabled(value),
                setReducedMotion: (value) => native.setReducedMotion(value),
                dispose() {
                    if (ended)
                        return;
                    ended = true;
                    if (focusTimer !== undefined)
                        clearTimeout(focusTimer);
                    list.off('itemLoading', loaded);
                    list.off('itemRecycling', recycled);
                    list.off('itemDisposing', recycled);
                    for (const row of rows.values()) {
                        if (row.timer !== undefined)
                            clearTimeout(row.timer);
                        row.release();
                    }
                    rows.clear();
                    peers.dispose();
                    native.dispose();
                    releaseOwnership();
                },
            };
            list.on('itemLoading', loaded);
            list.on('itemRecycling', recycled);
            list.on('itemDisposing', recycled);
            try {
                list.refresh();
            }
            catch (error) {
                driver.dispose();
                throw error;
            }
            return driver;
        },
    };
}
import { errorCode as joltErrorCode } from '../core/error-code.js'
//# sourceMappingURL=list-view.js.map