import { Application, View, isIOS } from '@nativescript/core';
import { prepareAnimation } from './animate.js';
import { createListChanges } from './core/list-changes.js';
import { onReducedMotion, reducedMotion } from './config.js';
import { layoutExit } from './core/layout-exit.js';
import { requireExitCapture } from './layout-exit.js';
import { nativeListEffects } from './list-changes-effects.js';
import { captureListFocus, listFocusAfterMotion } from './list-focus.js';
import { springs } from './transition.js';
const owners = new WeakMap();
export function adapterListChanges(view, options, adapter) {
    if (adapter.view !== view ||
        !['items', 'render', 'rows', 'layout', 'anchor', 'observeRecycling'].every((key) => typeof adapter[key] === 'function'))
        throw new TypeError(process.env.NODE_ENV !== 'production' ? 'Native list adapters must own their target, keyed rows, anchor and recycling lifecycle.' : joltErrorCode("JOH9AIP"));
    if (owners.has(view))
        throw new Error(process.env.NODE_ENV !== 'production' ? 'This list already has a listChanges controller.' : joltErrorCode("JIUI0NB"));
    const transition = typeof options.move === 'string'
        ? springs[options.move]
        : (options.move ?? springs.snappy);
    if (!transition)
        throw new TypeError(process.env.NODE_ENV !== 'production' ? 'Unknown list move spring.' : joltErrorCode("JTCN881"));
    prepareAnimation(view, { x: [0, 1], y: [0, 1], opacity: [0, 1] }, transition);
    if (layoutExit(options.exit) && !reducedMotion())
        requireExitCapture();
    const rows = () => {
        const result = adapter.rows().flatMap(({ item, target }) => {
            if (!target.isLoaded || !target.nativeViewProtected)
                return [];
            let local;
            const native = target.nativeViewProtected, host = view.nativeViewProtected;
            if (isIOS) {
                const layer = native.layer.presentationLayer() ?? native.layer;
                const hostLayer = host.layer.presentationLayer() ?? host.layer;
                const point = layer.convertPointToLayer(CGPointMake(0, 0), hostLayer);
                local = {
                    x: point.x - hostLayer.bounds.origin.x,
                    y: point.y - hostLayer.bounds.origin.y,
                };
            }
            else {
                const point = Array.create('int', 2), origin = Array.create('int', 2);
                native.getLocationOnScreen(point);
                host.getLocationOnScreen(origin);
                const density = native.getResources().getDisplayMetrics().density;
                local = {
                    x: (point[0] - origin[0]) / density,
                    y: (point[1] - origin[1]) / density,
                };
            }
            const size = target.getActualSize(), extent = view.getActualSize();
            if (!local ||
                size.height <= 0 ||
                size.width <= 0 ||
                local.x + size.width <= 0 ||
                local.x >= extent.width ||
                local.y + size.height <= 0 ||
                local.y >= extent.height)
                return [];
            return [{ key: options.key(item), target, x: local.x, y: local.y }];
        });
        if (new Set(result.map((row) => row.key)).size !== result.length ||
            new Set(result.map((row) => row.target)).size !== result.length)
            throw new TypeError(process.env.NODE_ENV !== 'production' ? 'Realized list rows must have unique current keys and targets.' : joltErrorCode("JXULN5W"));
        return result;
    };
    let result;
    let restoreFocus;
    const focusAfterMotion = listFocusAfterMotion(view, rows);
    const release = adapter.claim?.() ?? (() => { });
    try {
        result = createListChanges(options, {
            items: () => adapter.items(),
            render: (items) => adapter.render(items),
            rows,
            captureFocus: isIOS ? () => focusAfterMotion.capture() : undefined,
            layout: (callback) => adapter.layout(() => {
                const focus = restoreFocus;
                restoreFocus = undefined;
                focus?.();
                callback();
            }),
            anchor(keys) {
                restoreFocus = undefined;
                const focus = captureListFocus(view, rows()), anchor = adapter.anchor(keys);
                return (next) => {
                    anchor(next);
                    restoreFocus = () => {
                        if (!isIOS || !focus.accessibility)
                            focus(rows());
                    };
                };
            },
            reduced: reducedMotion,
            ...nativeListEffects(transition),
            observe(events) {
                const recycle = adapter.observeRecycling(events.recycle);
                const preference = onReducedMotion((value) => {
                    if (value)
                        events.stop();
                });
                view.on('unloaded', events.dispose);
                Application.on(Application.suspendEvent, events.stop);
                return () => {
                    restoreFocus = undefined;
                    focusAfterMotion.dispose();
                    recycle();
                    preference();
                    release();
                    view.off('unloaded', events.dispose);
                    Application.off(Application.suspendEvent, events.stop);
                    if (owners.get(view) === result)
                        owners.delete(view);
                };
            },
        });
    }
    catch (error) {
        release();
        throw error;
    }
    owners.set(view, result);
    return result;
}
import { errorCode as joltErrorCode } from './core/error-code.js'
//# sourceMappingURL=list-adapter.js.map