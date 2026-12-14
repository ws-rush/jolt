import { attach } from './context.js';
export function createWebScope(runtime, host, owners, forget, trace) {
    const entries = new Set();
    const adopted = new Map();
    const identity = {};
    let disposed = false, suspended = false, clearing = false;
    const assert = (active = false) => {
        if (disposed || clearing)
            throw new Error(process.env.NODE_ENV !== 'production' ? 'Web motion scope is disposed or resetting.' : joltErrorCode("JKYXZYE"));
        if (active && suspended)
            throw new Error(process.env.NODE_ENV !== 'production' ? 'Resume the Web motion scope before adding work.' : joltErrorCode("JANKQ5I"));
    };
    const validate = (resource) => {
        if (typeof resource !== 'function' &&
            (!resource ||
                (typeof resource.dispose !== 'function' &&
                    typeof resource.stop !== 'function')))
            throw new TypeError(process.env.NODE_ENV !== 'production' ? 'Expected a cleanup function or stop()/dispose() resource.' : joltErrorCode("J9RYMZ5"));
        if (owners.has(resource) && owners.get(resource) !== identity)
            throw new Error(process.env.NODE_ENV !== 'production' ? 'The resource already belongs to another Web motion scope.' : joltErrorCode("J4V09NW"));
        const finished = resource.finished;
        if (finished !== undefined && typeof finished?.then !== 'function')
            throw new TypeError(process.env.NODE_ENV !== 'production' ? 'Resource finished must be a promise.' : joltErrorCode("J4BDHKL"));
    };
    const destroy = (resource) => {
        if (typeof resource === 'function')
            resource();
        else if ('dispose' in resource)
            resource.dispose();
        else
            resource.stop();
    };
    const detach = (entry) => {
        const resource = entry.resource;
        entry.resource = undefined;
        entry.restart = undefined;
        if (resource) {
            adopted.delete(resource);
            owners.delete(resource);
        }
        return resource;
    };
    const release = (entry) => {
        const resource = detach(entry);
        if (resource)
            destroy(resource);
    };
    const remove = (entry) => {
        entries.delete(entry);
        release(entry);
    };
    const visit = (action, reverse = false) => {
        const errors = [];
        const batch = [...entries];
        if (reverse)
            batch.reverse();
        for (const entry of batch) {
            if (!entries.has(entry))
                continue;
            try {
                action(entry);
            }
            catch (error) {
                errors.push(error);
            }
        }
        if (errors.length)
            throw new AggregateError(errors, 'Web motion scope lifecycle failed.');
    };
    const adopt = (resource, retain = false) => {
        assert(true);
        validate(resource);
        const existing = adopted.get(resource);
        if (existing) {
            if (retain && !existing.retain)
                throw new Error(process.env.NODE_ENV !== 'production' ? 'Resource already belongs to this scope with a different lifetime.' : joltErrorCode("J2V0UAR"));
            return resource;
        }
        const entry = { resource, retain };
        adopted.set(resource, entry);
        owners.set(resource, identity);
        entries.add(entry);
        trace?.('adopted', resource);
        const finished = resource.finished;
        if (!retain && finished) {
            const settled = () => {
                if (entry.resource !== resource)
                    return;
                detach(entry);
                entries.delete(entry);
            };
            void finished.then(settled, settled);
        }
        return resource;
    };
    const start = (factory, retain = false) => {
        assert(true);
        const resource = factory();
        try {
            return adopt(resource, retain);
        }
        catch (error) {
            if (!owners.has(resource))
                destroy(resource);
            throw error;
        }
    };
    const activate = (entry) => {
        const child = runtime.scope();
        entry.resource = child;
        try {
            const result = entry.setup(child);
            if (result !== undefined) {
                if (result && typeof result.then === 'function')
                    throw new TypeError(process.env.NODE_ENV !== 'production' ? 'Web motion setup must be synchronous.' : joltErrorCode("JHL2XC7"));
                if (!child.disposed)
                    child.add(result);
                else if (!owners.has(result))
                    destroy(result);
            }
            // Setup can synchronously dispose/suspend its parent.
            if (disposed || suspended || !entries.has(entry)) {
                entry.resource = undefined;
                child.dispose();
            }
        }
        catch (error) {
            entry.resource = undefined;
            entries.delete(entry);
            try {
                child.dispose();
            }
            catch (cleanup) {
                throw new AggregateError([error, cleanup], 'Web motion setup and cleanup failed.');
            }
            throw error;
        }
    };
    const ownPlayback = (method) => ((...args) => {
        assert(true);
        const resource = runtime[method].apply(runtime, args);
        if (resource === undefined)
            return;
        try {
            return adopt(resource);
        }
        catch (error) {
            if (!owners.has(resource))
                destroy(resource);
            throw error;
        }
    });
    const scope = {
        get disposed() {
            return disposed;
        },
        get suspended() {
            return suspended;
        },
        get size() {
            return entries.size;
        },
        add: (resource) => adopt(resource),
        retain: (resource) => adopt(resource, true),
        resource: (setup) => start(setup, true),
        release(resource) {
            const entry = adopted.get(resource);
            if (entry)
                remove(entry);
        },
        borrow(resource) {
            assert();
            validateBorrow(resource);
            return resource;
        },
        scope: (setup) => start(() => runtime.scope(setup)),
        animate: ownPlayback('animate'),
        set: ownPlayback('set'),
        observeGeometry: (...args) => start(() => runtime.observeGeometry(...args)),
        map: ((source, input, output, options) => start(() => source.to(input, output, options), true)),
        subscribe(source, listener) {
            return scope.use((child) => child.add(source.subscribe(listener)));
        },
        use(setup) {
            assert();
            if (typeof setup !== 'function')
                throw new TypeError(process.env.NODE_ENV !== 'production' ? 'Expected a setup function.' : joltErrorCode("J0XAC91"));
            const entry = { setup };
            entries.add(entry);
            if (!suspended)
                activate(entry);
            return () => remove(entry);
        },
        suspend() {
            if (disposed || suspended)
                return;
            suspended = true;
            trace?.('suspended');
            visit((entry) => {
                if (entry.setup) {
                    release(entry);
                    return;
                }
                const resource = entry.resource;
                if (resource?.suspend && resource.resume) {
                    if (!resource.suspended) {
                        entry.restart = () => resource.resume();
                        resource.suspend();
                    }
                }
                else if (resource?.pause && resource.play) {
                    if (!resource.paused) {
                        entry.restart = () => resource.play();
                        resource.pause();
                    }
                }
                else if (!entry.retain)
                    remove(entry);
            });
        },
        resume() {
            if (disposed || !suspended)
                return;
            suspended = false;
            trace?.('resumed');
            visit((entry) => {
                if (disposed || suspended)
                    return;
                if (entry.setup)
                    activate(entry);
                else {
                    const restart = entry.restart;
                    entry.restart = undefined;
                    restart?.();
                }
            });
        },
        reset() {
            if (disposed || clearing)
                return;
            clearing = true;
            try {
                visit(remove, true);
            }
            finally {
                clearing = false;
            }
        },
        dispose() {
            if (disposed)
                return;
            disposed = true;
            trace?.('disposed');
            try {
                visit(remove, true);
            }
            finally {
                forget();
            }
        },
    };
    attach(scope, host, (create, retain) => start(create, retain));
    return scope;
}
function validateBorrow(resource) {
    if (!resource || (typeof resource !== 'function' && typeof resource !== 'object'))
        throw new TypeError(process.env.NODE_ENV !== 'production' ? 'Expected a borrowed resource.' : joltErrorCode("JIGWA14"));
}
import { errorCode as joltErrorCode } from '../core/error-code.js'
//# sourceMappingURL=scope.js.map