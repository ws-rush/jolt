import { nativeGestureEndpoints } from '../gesture-relations-native.js';
import { LayoutBase, ScrollView, View, isIOS, Trace } from '@nativescript/core';
import { sheetActions } from '../bottom-sheet/native.js';
import { getDriver } from '../driver/index.js';
import { ReorderHandle } from './handle.js';
import { nativeProbe } from '../native-probe.js';
function descendant(view, parent) {
    for (let current = view; current; current = current.parent)
        if (current === parent)
            return true;
    return false;
}
export function realizedRowsAdapter(container, options) {
    if (!(container instanceof LayoutBase) ||
        !options ||
        typeof options.items !== 'function')
        throw new TypeError(process.env.NODE_ENV !== 'production' ? 'Realized reorder requires a LayoutBase and items().' : joltErrorCode("JTPS64A"));
    let scroll = options.scroll;
    if (!scroll)
        for (let parent = container.parent; parent; parent = parent.parent)
            if (parent instanceof ScrollView) {
                scroll = parent;
                break;
            }
    if (!(scroll instanceof ScrollView) || !descendant(container, scroll))
        throw new TypeError(process.env.NODE_ENV !== 'production' ? 'Realized reorder requires a Core ScrollView ancestor.' : joltErrorCode("JYXSWH3"));
    const source = scroll;
    const axis = options.axis ?? (scroll.orientation === 'horizontal' ? 'x' : 'y');
    const direction = options.direction ?? 'ltr';
    if (!['x', 'y'].includes(axis) ||
        !['ltr', 'rtl'].includes(direction) ||
        (axis === 'x') !== (scroll.orientation === 'horizontal') ||
        (axis === 'y' && direction === 'rtl'))
        throw new TypeError(process.env.NODE_ENV !== 'production' ? 'Reorder axis must match its ScrollView; RTL needs the x axis.' : joltErrorCode("J6IZJNH"));
    const horizontal = axis === 'x', rtl = direction === 'rtl';
    const read = () => {
        const rows = [...options.items()];
        if (rows.length > 100 || new Set(rows.map((row) => row.target)).size !== rows.length)
            throw new TypeError(process.env.NODE_ENV !== 'production' ? 'Realized reorder supports at most 100 distinct retained rows.' : joltErrorCode("JHWDZ0Q"));
        for (const row of rows)
            if (!(row.target instanceof View) ||
                !descendant(row.target, container) ||
                (row.handle &&
                    (!(row.handle instanceof View) || !descendant(row.handle, row.target))))
                throw new TypeError(process.env.NODE_ENV !== 'production' ? 'Rows must be descendants of the container, with optional descendant handles.' : joltErrorCode("JT23KM7"));
        return rows;
    };
    read();
    return {
        view: container,
        items: read,
        subscribe(changed) {
            let ended = false, queued = false;
            const notify = () => {
                if (ended || queued)
                    return;
                queued = true;
                void Promise.resolve().then(() => {
                    queued = false;
                    if (!ended)
                        try {
                            changed();
                        }
                        catch (error) {
                            Trace.write(String(error), 'Jolt', Trace.messageType.error);
                        }
                });
            };
            container.on('layoutChanged', notify);
            return () => {
                ended = true;
                container.off('layoutChanged', notify);
            };
        },
        attach(config) {
            if (!source.isLoaded || !container.isLoaded)
                throw new Error(process.env.NODE_ENV !== 'production' ? 'Mount the ScrollView before attaching reorder input.' : joltErrorCode("JGQ7EX4"));
            let ended = false, queued = false;
            let activeKey;
            let layoutRelease;
            let focusGeneration = 0;
            let refreshRelease;
            const releases = [];
            let native;
            const focus = (key, accessible) => {
                const generation = ++focusGeneration;
                layoutRelease?.();
                // Resolve the identity after the host renderer reconciles its children.
                void Promise.resolve().then(() => {
                    if (ended || generation !== focusGeneration)
                        return;
                    layoutRelease = getDriver().afterLayout?.(container, () => {
                        layoutRelease = undefined;
                        if (ended)
                            return;
                        const row = read().find((row) => row.key === key);
                        const handle = row?.handle ?? row?.target;
                        if (!row || !handle?.isLoaded)
                            return;
                        const location = row.target.getLocationRelativeTo(source);
                        if (location) {
                            const size = row.target.getActualSize(), viewport = source.getActualSize();
                            const start = horizontal ? location.x : location.y;
                            const length = horizontal ? size.width : size.height;
                            const extent = horizontal ? viewport.width : viewport.height;
                            const delta = start < 0 ? start : Math.max(0, start + length - extent);
                            if (delta) {
                                if (horizontal)
                                    source.scrollToHorizontalOffset(source.horizontalOffset + delta, false);
                                else
                                    source.scrollToVerticalOffset(source.verticalOffset + delta, false);
                            }
                        }
                        handle.focus();
                        if (accessible)
                            handle.accessibilityScreenChanged();
                    });
                    container.requestLayout();
                });
            };
            const event = (state, index, destination) => {
                if (ended)
                    return;
                if (state === 1) {
                    activeKey = config.keyAt(index);
                    config.event({ type: 'start', index });
                }
                else if (state === 2) {
                    const key = activeKey;
                    activeKey = undefined;
                    config.event({ type: 'commit', index, toIndex: destination });
                    refresh();
                    if (key !== undefined)
                        focus(key, false);
                }
                else {
                    activeKey = undefined;
                    config.event({ type: 'cancel', geometryChanged: destination === 1 });
                }
            };
            const settings = JSON.stringify({
                longPress: config.longPress,
                edgeSize: config.edgeSize,
                edgeSpeed: config.edgeSpeed,
                reducedMotion: config.reducedMotion,
                horizontal,
                rtl,
            });
            if (isIOS) {
                if (typeof JoltRealizedReorder === 'undefined')
                    throw new Error(process.env.NODE_ENV !== 'production' ? 'Rebuild the native application for realized-row reorder.' : joltErrorCode("J8K7AJP"));
                if (horizontal && !JoltRealizedReorder.supportsAxes?.())
                    throw new Error(process.env.NODE_ENV !== 'production' ? 'Rebuild the native app to use horizontal reorder.' : joltErrorCode("JO42CJ6"));
                native = JoltRealizedReorder.attachContainerOptionsOnState(source.nativeViewProtected, container.nativeViewProtected, settings, event);
            }
            else {
                if (typeof org.rafaelaugusto.jolt.RealizedReorder === 'undefined')
                    throw new Error(process.env.NODE_ENV !== 'production' ? 'Rebuild the native application for realized-row reorder.' : joltErrorCode("J8K7AJP"));
                if (horizontal &&
                    !nativeProbe(() => org.rafaelaugusto.jolt.RealizedReorder.supportsAxes()))
                    throw new Error(process.env.NODE_ENV !== 'production' ? 'Rebuild the native app to use horizontal reorder.' : joltErrorCode("JO42CJ6"));
                native = new org.rafaelaugusto.jolt.RealizedReorder(source.nativeViewProtected, container.nativeViewProtected, settings, new org.rafaelaugusto.jolt.RealizedReorder.Listener({ onState: event }));
            }
            function update() {
                if (ended)
                    return;
                const rows = read();
                const positions = rows.map((row) => row.target.getLocationRelativeTo(container));
                if (rows.some((row, i) => !row.target.isLoaded ||
                    !row.target.nativeViewProtected ||
                    !positions[i] ||
                    (horizontal
                        ? row.target.getActualSize().width
                        : row.target.getActualSize().height) <= 0))
                    throw new Error(process.env.NODE_ENV !== 'production' ? 'Wait for realized reorder rows to finish layout.' : joltErrorCode("JBFIBHL"));
                const geometry = rows.map((row, i) => {
                    const size = row.target.getActualSize();
                    const start = horizontal ? positions[i].x : positions[i].y;
                    const length = horizontal ? size.width : size.height;
                    return { start: rtl ? -start - length : start, length };
                });
                if (geometry.some((row, i) => i > 0 && row.start < geometry[i - 1].start + geometry[i - 1].length - 0.5))
                    throw new TypeError(process.env.NODE_ENV !== 'production' ? 'Realized reorder items must follow the declared axis/direction without overlap.' : joltErrorCode("J31YWLJ"));
                const handles = rows.map((row) => row.handle ?? row.target);
                if (isIOS)
                    native.setRowsHandles(NSArray.arrayWithArray(rows.map((row) => row.target.nativeViewProtected)), NSArray.arrayWithArray(handles.map((view) => view.nativeViewProtected)));
                else {
                    const views = Array.create('android.view.View', rows.length), targets = Array.create('android.view.View', rows.length);
                    rows.forEach((row, i) => {
                        views[i] = row.target.nativeViewProtected;
                        targets[i] = handles[i].nativeViewProtected;
                    });
                    native.setRows(views, targets);
                }
                for (const release of releases.splice(0))
                    release();
                rows.forEach((row, index) => {
                    const handle = handles[index];
                    const move = (direction, accessible) => {
                        const current = config.indexOf(row.key);
                        if (current < 0)
                            return;
                        const key = config.move(current, direction);
                        if (key !== undefined) {
                            refresh();
                            focus(key, accessible);
                        }
                    };
                    releases.push(sheetActions(handle, [
                        { label: config.accessibility.moveUp, run: () => move(-1, true) },
                        { label: config.accessibility.moveDown, run: () => move(1, true) },
                    ]));
                    if (handle instanceof ReorderHandle) {
                        if (isIOS) {
                            const button = handle.nativeViewProtected;
                            const callback = (direction) => move(direction < 0 ? -1 : 1, false);
                            button.onMove = callback;
                            releases.push(() => {
                                if (button.onMove === callback)
                                    button.onMove = null;
                            });
                        }
                        else {
                            const button = handle.nativeViewProtected;
                            button.setMoveListener(new org.rafaelaugusto.jolt.ReorderHandle.MoveListener({
                                move: (direction) => move(direction < 0 ? -1 : 1, false),
                            }));
                            releases.push(() => button.setMoveListener(null));
                        }
                    }
                });
            }
            function refresh(movedKey) {
                if (!ended && movedKey !== undefined)
                    focus(movedKey, false);
                if (ended || queued)
                    return;
                queued = true;
                void Promise.resolve().then(() => {
                    if (ended)
                        return;
                    // A keyed host move can recreate Android native views without changing
                    // the container's bounds. Resolve those views after renderer layout.
                    const complete = () => {
                        refreshRelease = undefined;
                        queued = false;
                        if (!ended)
                            try {
                                update();
                            }
                            catch (error) {
                                native.cancel();
                                Trace.write(String(error), 'Jolt', Trace.messageType.error);
                            }
                    };
                    refreshRelease = getDriver().afterLayout?.(container, complete);
                    if (refreshRelease)
                        container.requestLayout();
                    else
                        complete();
                });
            }
            const peers = nativeGestureEndpoints((kind) => native.recognizer(kind));
            const result = {
                endpoint: (kind = 'longPress') => peers.endpoint(kind),
                refresh,
                cancel: () => native.cancel(),
                setEnabled: (value) => native.setEnabled(value),
                setReducedMotion: (value) => native.setReducedMotion(value),
                dispose() {
                    if (ended)
                        return;
                    ended = true;
                    layoutRelease?.();
                    refreshRelease?.();
                    for (const release of releases.splice(0))
                        release();
                    peers.dispose();
                    native.dispose();
                },
            };
            try {
                update();
                return result;
            }
            catch (error) {
                result.dispose();
                throw error;
            }
        },
    };
}
import { errorCode as joltErrorCode } from '../core/error-code.js'
//# sourceMappingURL=realized.js.map