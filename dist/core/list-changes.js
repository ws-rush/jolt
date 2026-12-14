import { itemKeys } from './reorder.js';
import { exitBudget, layoutExit, } from './layout-exit.js';
/** Key diff and lifecycle shared by Core ListView and explicit DOM/virtualizer adapters. */
export function createListChanges(options, host) {
    if (typeof options?.key !== 'function')
        throw new TypeError(process.env.NODE_ENV !== 'production' ? 'listChanges requires a stable key(item).' : joltErrorCode("JA0SNBT"));
    const exit = layoutExit(options.exit), budget = exitBudget(options.maxSnapshotPixels);
    if (options.enter !== undefined && typeof options.enter !== 'boolean')
        throw new TypeError(process.env.NODE_ENV !== 'production' ? 'List enter must be boolean.' : joltErrorCode("JKD71UL"));
    itemKeys(host.items(), options.key);
    let disposed = false, paused = false, operation;
    const moving = new Map();
    const recycle = (target) => {
        const motion = moving.get(target);
        moving.delete(target);
        motion?.dispose();
    };
    const stop = () => {
        operation?.stop();
        operation = undefined;
        for (const target of moving.keys())
            recycle(target);
    };
    let unobserve = () => { };
    const result = {
        get disposed() {
            return disposed;
        },
        get paused() {
            return paused;
        },
        stop,
        pause() {
            paused = true;
            stop();
        },
        play() {
            if (!disposed)
                paused = false;
        },
        dispose() {
            if (disposed)
                return;
            disposed = true;
            stop();
            unobserve();
        },
        update(items) {
            if (disposed)
                throw new Error(process.env.NODE_ENV !== 'production' ? 'List changes controller is disposed.' : joltErrorCode("JJVMSFJ"));
            if (!Array.isArray(items))
                throw new TypeError(process.env.NODE_ENV !== 'production' ? 'List updates need an immutable array.' : joltErrorCode("JAAUGUL"));
            const next = [...items], keys = itemKeys(next, options.key), keySet = new Set(keys);
            const previousKeys = itemKeys(host.items(), options.key), oldKeySet = new Set(previousKeys);
            const before = new Map(host.rows().map((row) => [row.key, row]));
            const restoreFocus = host.captureFocus?.();
            const restoreAnchor = host.anchor(previousKeys);
            // Read the displayed positions before cancelling the previous inverse transforms.
            stop();
            let resolve, reject, ended = false, detach;
            const finished = new Promise((yes, no) => {
                resolve = yes;
                reject = no;
            });
            void finished.catch(() => { });
            const copies = new Map();
            const finish = (complete, error) => {
                if (ended)
                    return;
                ended = true;
                detach?.();
                detach = undefined;
                for (const target of moving.keys())
                    recycle(target);
                for (const copy of copies.values())
                    copy.dispose();
                copies.clear();
                before.clear();
                restoreFocus?.();
                if (operation === handle)
                    operation = undefined;
                if (error !== undefined)
                    reject(error);
                else
                    resolve(complete);
            };
            const handle = {
                finished,
                stop: () => finish(false),
                then: finished.then.bind(finished),
            };
            operation = handle;
            try {
                let pixels = 0;
                if (exit && !paused && !host.reduced())
                    for (const [key, row] of before)
                        if (!keySet.has(key)) {
                            const copy = host.capture(row.target, budget - pixels);
                            if (copy) {
                                pixels += copy.pixels;
                                copies.set(key, copy);
                            }
                        }
                host.render(next);
                if (ended)
                    return handle;
                const run = () => {
                    if (ended)
                        return;
                    try {
                        const handles = [];
                        if (!paused && !host.reduced()) {
                            for (const copy of copies.values())
                                handles.push(copy.play(exit));
                            for (const row of host.rows()) {
                                const was = before.get(row.key), enter = !oldKeySet.has(row.key) && options.enter !== false;
                                if (!was && !enter)
                                    continue; // Existing data arriving from off-screen is not an insertion.
                                const x = was ? was.x - row.x : 0, y = was ? was.y - row.y : 0;
                                if (!enter && Math.abs(x) < 0.25 && Math.abs(y) < 0.25)
                                    continue;
                                const motion = host.move(row.target, x, y, enter);
                                moving.set(row.target, motion);
                                handles.push(motion.animation);
                            }
                        }
                        void Promise.all(handles.map((h) => h.finished)).then((values) => finish(values.every(Boolean)), (error) => finish(false, error));
                    }
                    catch (error) {
                        finish(false, error);
                    }
                };
                detach = host.layout(() => {
                    if (ended)
                        return;
                    try {
                        restoreAnchor(keys);
                        detach = host.layout(run);
                    }
                    catch (error) {
                        finish(false, error);
                    }
                });
            }
            catch (error) {
                finish(false, error);
                throw error;
            }
            return handle;
        },
    };
    unobserve = host.observe({ stop, dispose: result.dispose, recycle });
    return result;
}
import { errorCode as joltErrorCode } from './error-code.js'
//# sourceMappingURL=list-changes.js.map