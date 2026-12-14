/** One exclusive interaction lane; other coordinators and unrelated input remain independent. */
export function createMotionBehaviors(definitions, options, host) {
    // Copy policy so changing the caller's object cannot silently change an active run.
    const policies = new Map();
    for (const [name, definition] of Object.entries(definitions)) {
        if (!definition ||
            typeof definition.run !== 'function' ||
            !Number.isFinite(definition.priority ?? 0) ||
            (definition.when !== undefined && typeof definition.when !== 'function') ||
            (definition.equal !== undefined &&
                !['reject', 'replace'].includes(definition.equal)) ||
            (definition.blocks !== undefined &&
                (!Array.isArray(definition.blocks) ||
                    definition.blocks.some((n) => !Object.hasOwn(definitions, n)))))
            throw new TypeError(process.env.NODE_ENV !== 'production' ? `Invalid motion behavior "${name}".` : joltErrorCode("JCBAYNC"));
        policies.set(name, { ...definition, blocks: [...(definition.blocks ?? [])] });
    }
    if (options.rest !== undefined && !policies.has(options.rest))
        throw new TypeError(process.env.NODE_ENV !== 'production' ? 'The rest behavior must be declared.' : joltErrorCode("JS622WM"));
    const cancelled = Symbol('cancelled behavior');
    let serial = 0, disposed = false, paused = false, changing = false, restPending = false;
    let background = host.hidden();
    let unlisten = () => { };
    const isPaused = () => paused || background;
    let active;
    const policy = (name) => {
        const definition = policies.get(name);
        if (!definition)
            throw new TypeError(process.env.NODE_ENV !== 'production' ? `Unknown motion behavior "${name}".` : joltErrorCode("JS4WSOV"));
        return definition;
    };
    const report = (error, name) => {
        try {
            options.onError?.(error, name);
        }
        catch {
            /* Reporters cannot replace ownership. */
        }
    };
    const finish = (run, status, error) => {
        if (run.done)
            return;
        run.done = true;
        run.wake?.();
        if (active === run)
            active = undefined;
        try {
            run.scope.dispose();
        }
        catch (cleanup) {
            error =
                error === undefined
                    ? cleanup
                    : new AggregateError([error, cleanup], 'Behavior cleanup failed.');
            status = 'failed';
        }
        run.resolve({ status, ...(error === undefined ? {} : { error }) });
        if (error !== undefined)
            report(error, run.name);
    };
    const restore = (previous) => {
        if (!disposed && !active && options.rest !== undefined && previous !== options.rest) {
            restPending = isPaused();
            if (!isPaused()) {
                try {
                    controller.request(options.rest);
                }
                catch (error) {
                    report(error, options.rest);
                }
            }
        }
    };
    const allowed = (name) => {
        const candidate = policy(name);
        if (disposed || isPaused() || changing)
            return false;
        let permitted;
        changing = true;
        try {
            permitted = candidate.when?.() !== false;
        }
        finally {
            changing = false;
        }
        if (!permitted || disposed || isPaused())
            return false;
        if (!active)
            return true;
        const current = policy(active.name);
        if (current.blocks?.includes(name))
            return false;
        const delta = (candidate.priority ?? 0) - (current.priority ?? 0);
        return delta > 0 || (delta === 0 && candidate.equal === 'replace');
    };
    const cancel = (restoreRest) => {
        if (changing)
            return;
        restPending = false;
        const previous = active?.name;
        changing = true;
        try {
            if (active)
                finish(active, 'cancelled');
        }
        finally {
            changing = false;
        }
        if (restoreRest)
            restore(previous);
    };
    const controller = {
        get current() {
            return active?.name;
        },
        get disposed() {
            return disposed;
        },
        get paused() {
            return isPaused();
        },
        can: allowed,
        request(name) {
            const id = ++serial;
            if (!allowed(name))
                return { id, name, finished: Promise.resolve({ status: 'blocked' }), cancel() { } };
            // Guard/exclusion callbacks may have changed ownership; evaluate them before mutation.
            const definition = policy(name);
            changing = true;
            try {
                if (active)
                    finish(active, 'interrupted');
            }
            finally {
                changing = false;
            }
            if (disposed || isPaused())
                return {
                    id,
                    name,
                    finished: Promise.resolve({ status: 'cancelled' }),
                    cancel() { },
                };
            restPending = false;
            let resolve;
            const finished = new Promise((r) => {
                resolve = r;
            });
            const run = { id, name, scope: host.scope(), done: false, resolve };
            active = run;
            const checkpoint = () => {
                if (disposed || run.done || active !== run)
                    throw cancelled;
            };
            const context = {
                id,
                scope: run.scope,
                get active() {
                    return !disposed && !run.done && active === run;
                },
                checkpoint,
                async wait(work) {
                    checkpoint();
                    const result = await work;
                    checkpoint();
                    while (isPaused()) {
                        await new Promise((resolve) => {
                            const previous = run.wake;
                            run.wake = () => {
                                previous?.();
                                resolve();
                            };
                        });
                        checkpoint();
                    }
                    if (result === false)
                        throw cancelled;
                    return result;
                },
                guard(callback) {
                    return (...args) => {
                        if (context.active)
                            callback(...args);
                    };
                },
            };
            const settle = (status, error) => {
                if (run.done)
                    return;
                changing = true;
                try {
                    finish(run, status, error);
                }
                finally {
                    changing = false;
                }
                restore(name);
            };
            try {
                const work = definition.run(context);
                void Promise.resolve(work).then(() => settle('completed'), (error) => error === cancelled ? settle('cancelled') : settle('failed', error));
            }
            catch (error) {
                settle(error === cancelled ? 'cancelled' : 'failed', error === cancelled ? undefined : error);
            }
            return {
                id,
                name,
                finished,
                cancel() {
                    if (active === run)
                        cancel(true);
                },
            };
        },
        cancel() {
            cancel(true);
        },
        pause() {
            if (paused || disposed)
                return;
            paused = true;
            active?.scope.suspend();
        },
        play() {
            if (!paused || disposed)
                return;
            paused = false;
            if (!background)
                active?.scope.resume();
            wake();
        },
        stop() {
            cancel(false);
        },
        dispose() {
            if (disposed)
                return;
            disposed = true;
            unlisten();
            restPending = false;
            // Guards and cleanup may dispose reentrantly. Invalidate the current run too.
            const wasChanging = changing;
            changing = true;
            try {
                if (active)
                    finish(active, 'cancelled');
            }
            finally {
                changing = wasChanging;
                host.disposed?.();
            }
        },
    };
    const wake = () => {
        if (disposed || isPaused())
            return;
        active?.wake?.();
        if (active)
            active.wake = undefined;
        if (restPending) {
            restPending = false;
            restore();
        }
    };
    unlisten = host.visibility(() => {
        background = host.hidden();
        if (background)
            active?.scope.suspend();
        else if (!paused)
            active?.scope.resume();
        wake();
    });
    return controller;
}
import { errorCode as joltErrorCode } from './error-code.js'
//# sourceMappingURL=motion-behaviors.js.map