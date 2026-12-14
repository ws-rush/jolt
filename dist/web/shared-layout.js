import { copySpace, presentationCopy } from './presentation-copy.js';
import { validateLayout } from './layout.js';
/** Static DOM presentation copies; no rasterization, script, interactive clone or navigation. */
export function createSharedLayout(container, options, host) {
    if (!options || typeof options !== 'object')
        throw new TypeError(process.env.NODE_ENV !== 'production' ? 'Expected shared layout options.' : joltErrorCode("J86OL2O"));
    validateLayout(undefined, options.transition);
    const timeout = options.layoutTimeout ?? 500, maxElements = options.maxElements ?? 512;
    if (!Number.isFinite(timeout) ||
        timeout <= 0 ||
        timeout > 10000 ||
        !Number.isInteger(maxElements) ||
        maxElements < 1 ||
        maxElements > 4096)
        throw new RangeError(process.env.NODE_ENV !== 'production' ? 'Shared layout needs layoutTimeout in (0, 10000] and maxElements in [1, 4096].' : joltErrorCode("J1QLJZY"));
    const document = container.ownerDocument, view = document.defaultView;
    const attached = new Map();
    let disposed = false, paused = false, operation;
    let stage;
    const assert = () => {
        if (disposed)
            throw new Error(process.env.NODE_ENV !== 'production' ? 'Shared layout is disposed.' : joltErrorCode("JH8BTT1"));
        if (!container.isConnected || container.ownerDocument !== document)
            throw new Error(process.env.NODE_ENV !== 'production' ? 'The shared layout container is unavailable.' : joltErrorCode("JT8VG2U"));
    };
    const sameSpace = copySpace, snapshot = presentationCopy;
    const ensureStage = () => {
        if (stage)
            return stage;
        const root = document.createElement('div');
        if (typeof root.showPopover !== 'function')
            throw new Error(process.env.NODE_ENV !== 'production' ? 'unsupported-target' : joltErrorCode("JIZI4LM"));
        root.dataset.joltSharedStage = '';
        root.setAttribute('popover', 'manual');
        root.setAttribute('aria-hidden', 'true');
        root.inert = true;
        Object.assign(root.style, {
            all: 'initial',
            position: 'fixed',
            inset: '0px',
            width: '100vw',
            height: '100vh',
            margin: '0px',
            padding: '0px',
            border: 'none',
            background: 'transparent',
            overflow: 'visible',
            pointerEvents: 'none',
        });
        document.documentElement.append(root);
        try {
            root.showPopover();
        }
        catch (error) {
            root.remove();
            throw error;
        }
        stage = root;
        return root;
    };
    const removeStage = () => {
        stage?.remove();
        stage = undefined;
    };
    const cancel = (reason = 'cancelled') => operation?.finish({ status: 'cancelled', reason });
    const unwatch = host.preference(() => {
        if (host.reduced())
            cancel('reduced-motion');
    });
    const visibility = () => {
        if (document.hidden)
            cancel('suspended');
    };
    document.addEventListener('visibilitychange', visibility);
    const controller = {
        get active() {
            return !!operation;
        },
        get disposed() {
            return disposed;
        },
        get paused() {
            return paused;
        },
        get suspended() {
            return paused;
        },
        attach(target, key) {
            assert();
            if (!(target instanceof view.HTMLElement) ||
                target.ownerDocument !== document ||
                !container.contains(target))
                throw new TypeError(process.env.NODE_ENV !== 'production' ? 'Attach a declared HTMLElement inside the shared layout container.' : joltErrorCode("J61KRL1"));
            if (typeof key !== 'string' || !key.trim())
                throw new TypeError(process.env.NODE_ENV !== 'production' ? 'A shared identity must be a nonempty string.' : joltErrorCode("JNUF2XT"));
            if (attached.has(key) && !operation?.preparing)
                throw new Error(process.env.NODE_ENV !== 'production' ? 'Duplicate shared identity outside a transition.' : joltErrorCode("JIDUD40"));
            for (const [other, element] of attached)
                if (other !== key && (element.contains(target) || target.contains(element)))
                    throw new Error(process.env.NODE_ENV !== 'production' ? 'Shared identities cannot overlap.' : joltErrorCode("J81V3U0"));
            if (!attached.has(key) && attached.size >= 8)
                throw new RangeError(process.env.NODE_ENV !== 'production' ? 'At most eight shared identities may be attached.' : joltErrorCode("JWVLA9Z"));
            attached.set(key, target);
            return () => {
                if (attached.get(key) === target)
                    attached.delete(key);
            };
        },
        transition(change, transition = options.transition) {
            assert();
            if (paused)
                throw new Error(process.env.NODE_ENV !== 'production' ? 'Shared layout is paused.' : joltErrorCode("JWPM1JY"));
            validateLayout(change, transition);
            const previous = operation, budget = { remaining: maxElements };
            const flights = new Map();
            let captureError;
            try {
                for (const [key, target] of attached) {
                    const moving = previous?.flights.get(key);
                    const sources = moving?.copies.filter((copy) => copy.element.isConnected) ?? [];
                    if (sources.length)
                        flights.set(key, {
                            copies: sources.map((copy) => snapshot(copy.element, budget)),
                        });
                    else if (target.isConnected)
                        flights.set(key, { copies: [snapshot(target, budget)] });
                }
            }
            catch {
                captureError = 'unsupported-target';
            }
            previous?.finish({ status: 'cancelled', reason: 'interrupted' });
            let resolve;
            const finished = new Promise((done) => {
                resolve = done;
            });
            const hidden = new Set(), handles = [];
            const started = host.scheduler.now();
            let abort, observer, resize;
            let ended = false;
            const finish = (result) => {
                if (ended)
                    return;
                ended = true;
                host.scheduler.remove(task);
                abort?.abort();
                observer?.disconnect();
                resize?.disconnect();
                for (const handle of handles)
                    handle.stop();
                for (const flight of flights.values())
                    for (const copy of flight.copies) {
                        host.release(copy.element);
                        copy.element.remove();
                    }
                for (const target of hidden)
                    host.reveal(target);
                hidden.clear();
                flights.clear();
                if (operation === current) {
                    operation = undefined;
                    removeStage();
                }
                resolve(result);
            };
            const current = { flights, preparing: true, finish };
            operation = current;
            const task = {
                read() {
                    if (ended)
                        return;
                    if (!container.isConnected) {
                        finish({ status: 'cancelled', reason: 'unloaded' });
                        return;
                    }
                    if (host.reduced()) {
                        finish({ status: 'cancelled', reason: 'reduced-motion' });
                        return;
                    }
                    try {
                        const ready = [...flights.keys()].every((key) => {
                            const target = attached.get(key), box = target?.getBoundingClientRect();
                            return target?.isConnected && box && box.width > 0 && box.height > 0;
                        });
                        if (!ready) {
                            if (host.scheduler.now() - started >= timeout)
                                finish({
                                    status: 'unavailable',
                                    reason: [...flights.keys()].some((key) => !attached.get(key)?.isConnected)
                                        ? 'missing-target'
                                        : 'layout-timeout',
                                });
                            return;
                        }
                        current.preparing = false;
                        const root = ensureStage();
                        for (const [key, flight] of flights) {
                            const target = attached.get(key);
                            if (hidden.has(target))
                                host.reveal(target);
                            const incoming = snapshot(target, budget);
                            flight.target = target;
                            const source = flight.copies[0].rect, destination = incoming.rect;
                            for (const copy of flight.copies)
                                root.append(copy.element);
                            root.append(incoming.element);
                            host.hide(target);
                            hidden.add(target);
                            const from = (copy, to) => ({
                                x: to.left - copy.rect.left,
                                y: to.top - copy.rect.top,
                                scaleX: to.width / copy.rect.width,
                                scaleY: to.height / copy.rect.height,
                            });
                            for (const copy of flight.copies)
                                handles.push(host.animate(copy.element, { ...from(copy, destination), opacity: [1, 0] }, transition));
                            handles.push(host.animate(incoming.element, {
                                x: [source.left - destination.left, 0],
                                y: [source.top - destination.top, 0],
                                scaleX: [source.width / destination.width, 1],
                                scaleY: [source.height / destination.height, 1],
                                opacity: [0, 1],
                            }, transition));
                            flight.copies.push(incoming);
                        }
                        abort = new view.AbortController();
                        const invalidate = () => finish({ status: 'cancelled', reason: 'geometry-changed' });
                        document.addEventListener('scroll', invalidate, {
                            capture: true,
                            passive: true,
                            signal: abort.signal,
                        });
                        view.addEventListener('resize', invalidate, {
                            passive: true,
                            signal: abort.signal,
                        });
                        const boxes = new Map([...flights.values()].map((flight) => [
                            flight.target,
                            flight.target.getBoundingClientRect(),
                        ]));
                        const checkGeometry = () => {
                            for (const [target, original] of boxes) {
                                const box = target.getBoundingClientRect();
                                if (Math.abs(box.width - original.width) > 0.5 ||
                                    Math.abs(box.height - original.height) > 0.5 ||
                                    Math.abs(box.left - original.left) > 0.5 ||
                                    Math.abs(box.top - original.top) > 0.5) {
                                    invalidate();
                                    return;
                                }
                            }
                        };
                        observer = new view.MutationObserver((records) => {
                            if (!container.isConnected ||
                                [...flights.values()].some((flight) => !flight.target?.isConnected))
                                finish({ status: 'cancelled', reason: 'unloaded' });
                            else if (records.some((record) => [...boxes.keys()].some((target) => record.target === target || record.target.contains(target))))
                                checkGeometry();
                        });
                        // Observe host geometry mutations too: an opacity-hidden destination
                        // may not receive ResizeObserver delivery in WebKit. This also catches
                        // position changes, which ResizeObserver intentionally does not report.
                        observer.observe(document, {
                            subtree: true,
                            childList: true,
                            attributes: true,
                            attributeFilter: ['style', 'class', 'hidden'],
                        });
                        resize = new view.ResizeObserver(checkGeometry);
                        for (const target of boxes.keys())
                            resize.observe(target, { box: 'border-box' });
                        void Promise.all(handles.map((handle) => handle.finished)).then((results) => finish({
                            status: results.every(Boolean) ? 'completed' : 'cancelled',
                            ...(results.every(Boolean) ? {} : { reason: 'interrupted' }),
                        }));
                    }
                    catch {
                        finish({ status: 'unavailable', reason: 'unsupported-target' });
                    }
                },
                update: () => !ended && current.preparing,
            };
            const handle = {
                finished,
                cancel: () => finish({ status: 'cancelled', reason: 'cancelled' }),
                stop: () => finish({ status: 'cancelled', reason: 'cancelled' }),
            };
            try {
                try {
                    if (!captureError && flights.size && !host.reduced()) {
                        const root = ensureStage();
                        for (const [key, flight] of flights) {
                            for (const copy of flight.copies)
                                root.append(copy.element);
                            const target = attached.get(key);
                            host.hide(target);
                            hidden.add(target);
                        }
                    }
                }
                catch {
                    captureError = 'unsupported-target';
                }
                const result = change();
                if (result && typeof result.then === 'function')
                    throw new TypeError(process.env.NODE_ENV !== 'production' ? 'Shared layout mutations must be synchronous; await data before transitioning.' : joltErrorCode("JD9MBE0"));
                if (captureError || !flights.size)
                    finish({ status: 'unavailable', reason: captureError ?? 'missing-source' });
                else if (host.reduced())
                    finish({ status: 'cancelled', reason: 'reduced-motion' });
                else
                    host.scheduler.add(task);
            }
            catch (error) {
                finish({ status: 'cancelled', reason: 'cancelled' });
                throw error;
            }
            return handle;
        },
        cancel: () => cancel(),
        pause() {
            if (!disposed) {
                paused = true;
                cancel('suspended');
            }
        },
        play() {
            if (!disposed)
                paused = false;
        },
        suspend() {
            controller.pause();
        },
        resume() {
            controller.play();
        },
        dispose() {
            if (disposed)
                return;
            disposed = true;
            try {
                cancel('unloaded');
                removeStage();
            }
            finally {
                attached.clear();
                unwatch();
                document.removeEventListener('visibilitychange', visibility);
                host.forget();
            }
        },
    };
    return controller;
}
import { errorCode as joltErrorCode } from '../core/error-code.js'
//# sourceMappingURL=shared-layout.js.map