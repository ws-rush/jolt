import { effectOptions, effectTarget } from './effect.js';
import { bounded } from './surface-effect.js';
/** Router ownership stays with the application; cancellation only ends the visual flight. */
export function createSharedNavigation(container, options, host) {
    effectTarget(container, host);
    effectOptions(options, [
        'transition',
        'layoutTimeout',
        'maxElements',
        'navigationTimeout',
    ]);
    const timeout = bounded(options.navigationTimeout ?? 3000, 'navigationTimeout', 1, 10000);
    const layoutTimeout = bounded(options.layoutTimeout ?? 500, 'layoutTimeout', 1, 10000);
    const layout = host.sharedLayout(container, {
        ...options,
        layoutTimeout: Math.min(10000, timeout + layoutTimeout),
    });
    const attached = new Map();
    let ended = false, held = false, state = 'idle';
    let operation;
    let unregister = () => { };
    const handle = {
        get disposed() {
            return ended;
        },
        get paused() {
            return held;
        },
        get state() {
            return state;
        },
        attach(target, tag) {
            if (ended)
                throw new Error(process.env.NODE_ENV !== 'production' ? 'Shared navigation is disposed.' : joltErrorCode("J6LUOAP"));
            effectTarget(target, host);
            if (!container.contains(target) || typeof tag !== 'string' || !tag.trim())
                throw new TypeError(process.env.NODE_ENV !== 'production' ? 'Attach a tagged element inside the navigation container.' : joltErrorCode("JFREU0P"));
            if (attached.has(tag) && (!operation || operation.tag !== tag))
                throw new Error(process.env.NODE_ENV !== 'production' ? 'Duplicate shared navigation tag.' : joltErrorCode("J2237TV"));
            attached.set(tag, target);
            if (operation?.tag === tag && operation.ready)
                operation.attach?.();
            return () => {
                if (attached.get(tag) === target)
                    attached.delete(tag);
            };
        },
        navigate(request) {
            effectOptions(request, ['tag', 'navigate', 'transition']);
            if (typeof request.tag !== 'string' ||
                !request.tag.trim() ||
                typeof request.navigate !== 'function')
                throw new TypeError(process.env.NODE_ENV !== 'production' ? 'Navigation needs a tag and route callback.' : joltErrorCode("J7YPT72"));
            const unavailable = (reason) => ({
                finished: Promise.resolve({ status: 'unavailable', reason, navigated: false }),
                cancel() { },
            });
            if (ended)
                return unavailable('disposed');
            if (held)
                return unavailable('paused');
            if (operation)
                return unavailable('busy');
            let resolve;
            const finished = new Promise((done) => {
                resolve = done;
            });
            let done = false, navigated = false, routeReady = false, visualResult, flight;
            let detachSource, detachTarget, clearTimer;
            const finish = (result) => {
                if (done)
                    return;
                done = true;
                clearTimer?.();
                flight?.cancel();
                detachSource?.();
                detachTarget?.();
                if (operation === current) {
                    operation = undefined;
                    if (!ended)
                        state = 'idle';
                }
                resolve(result);
            };
            const current = {
                tag: request.tag,
                ready: false,
                attach: () => {
                    const target = attached.get(request.tag);
                    if (target?.isConnected && !done) {
                        detachTarget?.();
                        detachTarget = layout.attach(target, request.tag);
                    }
                },
                finish,
            };
            operation = current;
            state = 'preparing';
            const conclude = () => {
                if (routeReady && visualResult)
                    finish({ ...visualResult, navigated });
            };
            try {
                const source = attached.get(request.tag);
                if (source?.isConnected)
                    detachSource = layout.attach(source, request.tag);
                clearTimer = host.after(timeout, () => finish({ status: 'unavailable', reason: 'navigation-timeout', navigated }));
                flight = layout.transition(() => {
                    detachSource?.();
                    attached.delete(request.tag);
                    navigated = true;
                    const result = request.navigate({ animated: false });
                    void Promise.resolve(result).then(() => {
                        if (done)
                            return;
                        routeReady = true;
                        current.ready = true;
                        clearTimer?.();
                        state = 'running';
                        try {
                            current.attach();
                            conclude();
                        }
                        catch (error) {
                            finish({ status: 'failed', reason: 'navigation-error', error, navigated });
                        }
                    }, (error) => finish({ status: 'failed', reason: 'navigation-error', error, navigated }));
                }, request.transition);
                if (done)
                    flight.cancel();
                void flight.finished.then((result) => {
                    visualResult = result;
                    conclude();
                });
            }
            catch (error) {
                finish({ status: 'failed', reason: 'navigation-error', error, navigated });
            }
            return {
                finished,
                cancel: () => finish({ status: 'cancelled', reason: 'cancelled', navigated }),
            };
        },
        cancel() {
            operation?.finish({ status: 'cancelled', reason: 'cancelled', navigated: true });
        },
        pause() {
            if (!ended) {
                held = true;
                handle.cancel();
                layout.pause();
            }
        },
        play() {
            if (!ended) {
                held = false;
                layout.play();
            }
        },
        dispose() {
            if (ended)
                return;
            ended = true;
            handle.cancel();
            state = 'disposed';
            attached.clear();
            layout.dispose();
            unregister();
        },
    };
    try {
        unregister = host.register(container, handle, () => {
            if (!container.isConnected)
                handle.dispose();
        });
        return handle;
    }
    catch (error) {
        handle.dispose();
        throw error;
    }
}
import { errorCode as joltErrorCode } from '../core/error-code.js'
//# sourceMappingURL=shared-navigation.js.map