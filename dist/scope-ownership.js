import { Application } from '@nativescript/core';
const owners = new WeakMap();
/** Ownership without the feature shortcuts, for bindings that own their own work. */
export function scopeOwnership() {
    const entries = new Set();
    const adopted = new Map();
    const identity = {};
    let disposed = false;
    let suspended = false;
    let manualSuspension = false;
    let background = false;
    let watching = false;
    let clearing = false;
    const assertAlive = () => {
        if (disposed)
            throw new Error(process.env.NODE_ENV !== 'production' ? 'Motion scope is disposed.' : joltErrorCode("J2L7RM2"));
        if (clearing)
            throw new Error(process.env.NODE_ENV !== 'production' ? 'Motion scope is resetting.' : joltErrorCode("JQYAVJ4"));
    };
    const assertActive = () => {
        assertAlive();
        // A component may mount while the app is inactive. Adopt its work paused.
        if (manualSuspension)
            throw new Error(process.env.NODE_ENV !== 'production' ? 'Motion scope is suspended; resume it before starting work.' : joltErrorCode("JE1QWNH"));
    };
    const validate = (resource) => {
        if (typeof resource !== 'function' &&
            (!resource ||
                (typeof resource.dispose !== 'function' &&
                    typeof resource.stop !== 'function')))
            throw new TypeError(process.env.NODE_ENV !== 'production' ? 'A motion resource must be a cleanup function or expose stop()/dispose().' : joltErrorCode("JPC5QMU"));
        const finished = resource.finished;
        if (finished && typeof finished.then !== 'function')
            throw new TypeError(process.env.NODE_ENV !== 'production' ? 'Resource finished must be a promise.' : joltErrorCode("J4BDHKL"));
        if (owners.has(resource) && owners.get(resource) !== identity)
            throw new Error(process.env.NODE_ENV !== 'production' ? 'Motion resource already belongs to another scope.' : joltErrorCode("J9Q4031"));
    };
    const forget = (entry) => {
        const resource = entry.resource;
        if (resource) {
            owners.delete(resource);
            adopted.delete(resource);
            entry.resource = undefined;
        }
        entry.resume = false;
    };
    const disposeResource = (resource) => {
        if (typeof resource === 'function')
            resource();
        else if (typeof resource.dispose === 'function')
            resource.dispose();
        else
            resource.stop();
    };
    const release = (entry) => {
        const resource = entry.resource;
        forget(entry);
        if (!resource)
            return;
        disposeResource(resource);
    };
    const unwatchIfEmpty = () => {
        if (!watching || entries.size)
            return;
        Application.off(Application.suspendEvent, appSuspend);
        Application.off(Application.resumeEvent, appResume);
        watching = false;
    };
    const remove = (entry) => {
        entries.delete(entry);
        unwatchIfEmpty();
        release(entry);
    };
    const attach = (entry, resource) => {
        validate(resource);
        if (adopted.has(resource))
            throw new Error(process.env.NODE_ENV !== 'production' ? 'Subscription factory returned an already owned resource.' : joltErrorCode("JH5JKTB"));
        entry.resource = resource;
        adopted.set(resource, entry);
        owners.set(resource, identity);
        const finished = resource.finished;
        if (!entry.setup && !entry.retained && finished) {
            const settled = () => {
                if (entry.resource !== resource)
                    return;
                forget(entry);
                entries.delete(entry);
                unwatchIfEmpty();
            };
            void finished.then(settled, settled);
        }
    };
    const startSubscription = (entry) => {
        const resource = entry.setup();
        validate(resource);
        // Setup may synchronously navigate away, suspend or remove its own scope.
        if (disposed || suspended || !entries.has(entry)) {
            if (!owners.has(resource))
                disposeResource(resource);
            return;
        }
        attach(entry, resource);
    };
    // One bad cleanup must not strand the other subscriptions.
    const visit = (action) => {
        const errors = [];
        for (const entry of [...entries]) {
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
            throw new AggregateError(errors, 'Motion scope cleanup/lifecycle failed.');
    };
    const hold = (entry) => {
        if (entry.setup) {
            release(entry);
            return;
        }
        const resource = entry.resource;
        if (entry.retained &&
            typeof resource?.suspend === 'function' &&
            typeof resource.resume === 'function') {
            entry.resume = resource.suspended !== true;
            if (entry.resume)
                resource.suspend();
        }
        else if (typeof resource?.pause === 'function' &&
            typeof resource.play === 'function') {
            entry.resume = resource.paused !== true;
            if (entry.resume)
                resource.pause();
        }
        else if (!entry.retained)
            remove(entry);
    };
    // App events and explicit/KeepAlive suspension must not clear each other.
    const synchronize = () => {
        const next = manualSuspension || (watching ? background : Application.suspended);
        if (disposed || suspended === next)
            return;
        suspended = next;
        if (suspended)
            visit(hold);
        else
            visit((entry) => {
                if (disposed || suspended)
                    return;
                if (entry.setup)
                    startSubscription(entry);
                else if (entry.resume) {
                    entry.resume = false;
                    const resource = entry.resource;
                    if (entry.retained &&
                        typeof resource.resume === 'function' &&
                        typeof resource.suspend === 'function')
                        resource.resume();
                    else
                        resource.play?.();
                }
            });
    };
    const appSuspend = () => {
        background = true;
        synchronize();
    };
    const appResume = () => {
        background = false;
        synchronize();
    };
    // Pause before NativeScript unloads the background root; observe only while owned.
    const watch = () => {
        if (watching)
            return;
        background = Application.suspended;
        watching = true;
        Application.on(Application.suspendEvent, appSuspend);
        Application.on(Application.resumeEvent, appResume);
        synchronize();
    };
    const startOwned = (factory) => {
        assertActive();
        const resource = factory();
        try {
            return scope.add(resource);
        }
        catch (error) {
            if (!owners.has(resource))
                disposeResource(resource);
            throw error;
        }
    };
    const scope = {
        get disposed() {
            return disposed;
        },
        get suspended() {
            return manualSuspension || (watching ? background : Application.suspended);
        },
        get size() {
            return entries.size;
        },
        add(resource) {
            assertActive();
            validate(resource);
            if (adopted.has(resource))
                return resource;
            const entry = { resume: false };
            attach(entry, resource);
            watch();
            entries.add(entry);
            if (suspended)
                hold(entry);
            return resource;
        },
        retain(resource) {
            assertAlive();
            validate(resource);
            const existing = adopted.get(resource);
            if (existing) {
                if (!existing.retained)
                    throw new Error(process.env.NODE_ENV !== 'production' ? 'Resource already adopted with a different lifetime.' : joltErrorCode("JND0HKJ"));
                return resource;
            }
            const entry = { resume: false, retained: true };
            attach(entry, resource);
            try {
                watch();
                entries.add(entry);
                if (suspended)
                    hold(entry);
            }
            catch (error) {
                remove(entry);
                throw error;
            }
            return resource;
        },
        resource(setup) {
            assertAlive();
            const made = setup();
            try {
                assertAlive();
                validate(made);
            }
            catch (error) {
                if (!owners.has(made))
                    disposeResource(made);
                throw error;
            }
            return scope.retain(made);
        },
        release(resource) {
            const entry = adopted.get(resource);
            if (entry)
                remove(entry);
        },
        use(setup) {
            assertAlive();
            if (typeof setup !== 'function')
                throw new TypeError(process.env.NODE_ENV !== 'production' ? 'Motion subscription needs a factory.' : joltErrorCode("J9F8DAU"));
            const entry = { setup, resume: false };
            watch();
            entries.add(entry);
            try {
                if (!suspended)
                    startSubscription(entry);
            }
            catch (error) {
                remove(entry);
                throw error;
            }
            return () => remove(entry);
        },
        suspend() {
            if (disposed)
                return;
            manualSuspension = true;
            synchronize();
        },
        resume() {
            if (disposed)
                return;
            manualSuspension = false;
            synchronize();
        },
        reset() {
            if (disposed || clearing)
                return;
            clearing = true;
            try {
                visit(remove);
            }
            finally {
                clearing = false;
            }
        },
        dispose() {
            if (disposed)
                return;
            disposed = true;
            visit(remove);
        },
    };
    return [scope, startOwned, assertAlive, assertActive];
}
import { errorCode as joltErrorCode } from './core/error-code.js'
//# sourceMappingURL=scope-ownership.js.map