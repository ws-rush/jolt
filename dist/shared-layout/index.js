import { Application } from '@nativescript/core';
import { toView } from '../animate.js';
import { reducedMotion, onReducedMotion } from '../config.js';
import { getDriver } from '../driver/index.js';
import { timing, tracks } from './timing.js';
import { capture } from './native.js';
const scopes = new WeakMap();
const owners = new WeakMap();
const inside = (view, host) => {
    for (let current = view; current; current = current.parent)
        if (current === host)
            return true;
    return false;
};
/** Optional same-page shared identities; all moving snapshots are evaluated by the native runtime. */
export function sharedLayout(container, options = {}) {
    const host = toView(container);
    if (scopes.has(host))
        throw new Error(process.env.NODE_ENV !== 'production' ? 'This container already has a shared layout owner.' : joltErrorCode("JV5L0I7"));
    const defaultTiming = timing(options.transition);
    const timeout = options.layoutTimeout ?? 500, budget = options.maxSnapshotPixels ?? 8_000_000;
    if (!Number.isFinite(timeout) || timeout <= 0 || timeout > 10_000)
        throw new RangeError(process.env.NODE_ENV !== 'production' ? 'layoutTimeout must be between 0 and 10000 ms.' : joltErrorCode("JK0U2DK"));
    if (!Number.isSafeInteger(budget) || budget <= 0 || budget > 32_000_000)
        throw new RangeError(process.env.NODE_ENV !== 'production' ? 'maxSnapshotPixels must be a positive integer at most 32000000.' : joltErrorCode("J9PA1TB"));
    const attached = new Map();
    let operation, disposed = false, paused = false, suspended = false;
    const cancel = (reason = 'cancelled') => operation?.finish({ status: 'cancelled', reason });
    const unload = () => cancel('unloaded');
    const suspend = () => {
        suspended = true;
        cancel('suspended');
    };
    const resume = () => {
        suspended = false;
    };
    const releaseMotion = onReducedMotion((value) => {
        if (value)
            cancel('reduced-motion');
    });
    const control = {
        get active() {
            return !!operation;
        },
        get paused() {
            return paused || suspended;
        },
        attach(target, key, config = {}) {
            if (disposed)
                throw new Error(process.env.NODE_ENV !== 'production' ? 'Shared layout is disposed.' : joltErrorCode("JH8BTT1"));
            if (typeof key !== 'string' || !key.trim())
                throw new TypeError(process.env.NODE_ENV !== 'production' ? 'Shared layout needs a nonempty string identity.' : joltErrorCode("JMO989P"));
            if (config.content !== undefined &&
                config.content !== 'image' &&
                config.content !== 'container')
                throw new TypeError(process.env.NODE_ENV !== 'production' ? 'Unknown shared layout content mode.' : joltErrorCode("JY4XM9U"));
            if (config.radius !== undefined &&
                (!Number.isFinite(config.radius) || config.radius < 0))
                throw new RangeError(process.env.NODE_ENV !== 'production' ? 'Shared layout radius must be finite and nonnegative.' : joltErrorCode("J6MX8HU"));
            const view = toView(target);
            if (view === host || !inside(view, host))
                throw new Error(process.env.NODE_ENV !== 'production' ? 'Attach a descendant of the shared layout container.' : joltErrorCode("J50JTJW"));
            const previous = attached.get(key);
            if (previous?.view === view)
                throw new Error(process.env.NODE_ENV !== 'production' ? `Identity "${key}" is already attached.` : joltErrorCode("JAW1I39"));
            if (previous && !operation?.preparing)
                throw new Error(process.env.NODE_ENV !== 'production' ? `Duplicate shared layout identity "${key}".` : joltErrorCode("J2SR175"));
            if (owners.has(view))
                throw new Error(process.env.NODE_ENV !== 'production' ? 'This view already belongs to a shared layout identity.' : joltErrorCode("JAAU3F5"));
            for (const [id, entry] of attached)
                if (id !== key && (inside(view, entry.view) || inside(entry.view, view)))
                    throw new Error(process.env.NODE_ENV !== 'production' ? 'Shared layout identities cannot overlap.' : joltErrorCode("J3IZZGA"));
            if (!previous && attached.size >= 8)
                throw new RangeError(process.env.NODE_ENV !== 'production' ? 'A shared layout supports at most eight simultaneous identities.' : joltErrorCode("JJEJSTL"));
            previous?.detach();
            const entry = {
                view,
                image: config.content === 'image',
                radius: () => config.radius ??
                    (typeof view.borderRadius === 'number' ? view.borderRadius : 0),
                detach() {
                    view.off('unloaded', entry.detach);
                    if (attached.get(key) === entry)
                        attached.delete(key);
                    if (owners.get(view) === control)
                        owners.delete(view);
                },
            };
            attached.set(key, entry);
            owners.set(view, control);
            view.on('unloaded', entry.detach);
            return entry.detach;
        },
        transition(change, input) {
            if (disposed)
                throw new Error(process.env.NODE_ENV !== 'production' ? 'Shared layout is disposed.' : joltErrorCode("JH8BTT1"));
            if (paused || suspended)
                throw new Error(process.env.NODE_ENV !== 'production' ? 'Shared layout is paused.' : joltErrorCode("JWPM1JY"));
            if (typeof change !== 'function')
                throw new TypeError(process.env.NODE_ENV !== 'production' ? 'Shared layout needs a synchronous mutation.' : joltErrorCode("JSN7N96"));
            const transition = timing(input ?? defaultTiming);
            let settle, ended = false, timer, detach;
            const finished = new Promise((resolve) => {
                settle = resolve;
            });
            const previous = operation;
            const flights = previous?.flights ?? new Map();
            previous?.finish({ status: 'cancelled', reason: 'interrupted' }, true);
            const current = {
                flights,
                preparing: true,
                finish(result, preserve = false) {
                    if (ended)
                        return;
                    ended = true;
                    if (timer !== undefined)
                        clearTimeout(timer);
                    detach?.();
                    if (!preserve) {
                        for (const flight of flights.values())
                            flight.dispose();
                        flights.clear();
                    }
                    if (operation === current)
                        operation = undefined;
                    settle(result);
                },
            };
            operation = current;
            const handle = {
                finished,
                cancel: () => current.finish({ status: 'cancelled', reason: 'cancelled' }),
                stop: () => handle.cancel(),
            };
            const used = () => [...flights.values()].reduce((sum, flight) => sum + flight.pixels(), 0);
            try {
                let unavailable;
                if (reducedMotion())
                    unavailable = 'reduced-motion';
                else if (!host.isLoaded || !host.nativeViewProtected)
                    unavailable = 'unloaded';
                else {
                    for (const [key, flight] of flights)
                        if (!flight.freeze(budget - used() + flight.pixels())) {
                            unavailable = 'unsupported-target';
                            break;
                        }
                    if (!unavailable)
                        for (const [key, entry] of attached) {
                            if (flights.has(key))
                                continue;
                            const flight = capture(entry.view, entry.image, entry.radius(), budget - used());
                            if (!flight) {
                                unavailable = 'unsupported-target';
                                break;
                            }
                            flights.set(key, flight);
                        }
                    if (!flights.size)
                        unavailable ??= 'missing-source';
                }
                const result = change();
                if (result && typeof result.then === 'function') {
                    void Promise.resolve(result).catch(() => { });
                    throw new TypeError(process.env.NODE_ENV !== 'production' ? 'Shared layout mutations must be synchronous; await data before transition().' : joltErrorCode("JVS1N7T"));
                }
                if (unavailable)
                    current.finish({ status: 'unavailable', reason: unavailable });
                if (!ended) {
                    timer = setTimeout(() => current.finish({ status: 'unavailable', reason: 'layout-timeout' }), timeout);
                    void Promise.resolve().then(() => {
                        if (ended)
                            return;
                        try {
                            if (!getDriver().afterLayout) {
                                current.finish({ status: 'unavailable', reason: 'unsupported-target' });
                                return;
                            }
                            detach = getDriver().afterLayout(host, () => {
                                if (ended)
                                    return;
                                current.preparing = false;
                                if (timer !== undefined)
                                    clearTimeout(timer);
                                try {
                                    const prepared = [];
                                    for (const [key, flight] of flights) {
                                        const entry = attached.get(key);
                                        if (!entry || !entry.view.isLoaded || !inside(entry.view, host)) {
                                            current.finish({ status: 'unavailable', reason: 'missing-target' });
                                            return;
                                        }
                                        const target = flight.prepare(entry.view, entry.image, entry.radius(), budget - used() + flight.pixels());
                                        if (!target) {
                                            current.finish({
                                                status: 'unavailable',
                                                reason: 'unsupported-target',
                                            });
                                            return;
                                        }
                                        prepared.push({
                                            flight,
                                            json: tracks(flight, JSON.parse(target), transition),
                                        });
                                    }
                                    let remaining = prepared.length;
                                    for (const { flight, json } of prepared)
                                        flight.play(json, (completed) => {
                                            if (ended)
                                                return;
                                            if (!completed)
                                                current.finish({
                                                    status: 'cancelled',
                                                    reason: 'geometry-changed',
                                                });
                                            else if (--remaining === 0)
                                                current.finish({ status: 'completed' });
                                        });
                                }
                                catch {
                                    current.finish({ status: 'unavailable', reason: 'unsupported-target' });
                                }
                            });
                            host.requestLayout();
                        }
                        catch {
                            current.finish({ status: 'unavailable', reason: 'unsupported-target' });
                        }
                    });
                }
            }
            catch (error) {
                handle.cancel();
                throw error;
            }
            return handle;
        },
        cancel: () => cancel(),
        pause() {
            paused = true;
            cancel();
        },
        play() {
            paused = false;
        },
        dispose() {
            if (disposed)
                return;
            disposed = true;
            cancel();
            for (const entry of [...attached.values()])
                entry.detach();
            releaseMotion();
            host.off('unloaded', unload);
            Application.off(Application.suspendEvent, suspend);
            Application.off(Application.resumeEvent, resume);
            scopes.delete(host);
        },
    };
    scopes.set(host, control);
    host.on('unloaded', unload);
    Application.on(Application.suspendEvent, suspend);
    Application.on(Application.resumeEvent, resume);
    return control;
}
import { errorCode as joltErrorCode } from '../core/error-code.js'
//# sourceMappingURL=index.js.map