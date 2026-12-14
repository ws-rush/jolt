import { playbackSource } from './playback.js';
const adapters = new WeakSet();
/** Shared native/browser ownership; no timers or frame sampling. Delays reserve demand. */
export function createRenderActivity(adapter, host) {
    if (!adapter ||
        typeof adapter.change !== 'function' ||
        typeof adapter.redraw !== 'function')
        throw new TypeError(process.env.NODE_ENV !== 'production' ? 'Rendering activity needs change(active) and redraw().' : joltErrorCode("J921WT1"));
    if (adapters.has(adapter))
        throw new Error(process.env.NODE_ENV !== 'production' ? 'This renderer already has an activity owner; use activity.scope().' : joltErrorCode("J2LG71H"));
    const owners = new Set();
    const clearEntry = (entry) => {
        entry.off();
        entry.off = () => { };
        entry.running = () => false;
        entry.animation = undefined;
    };
    const releaseHost = () => {
        if (!ended)
            return;
        host = { hidden: () => false, visibility: () => () => { }, error: () => { } };
        adapter = { change: () => { }, redraw: () => { } };
        unwatch = () => { };
    };
    let active = false, ended = false, notifying = false, dirty = false, redraw = false;
    let count = 0;
    let unwatch = () => { };
    const blocked = (owner) => owner.disposed || owner.paused || !!(owner.parent && blocked(owner.parent));
    const demand = (owner) => !blocked(owner) &&
        ([...owner.entries].some((entry) => entry.running()) ||
            [...owner.children].some(demand));
    const invoke = (callback) => {
        try {
            callback();
        }
        catch (error) {
            host.error(error);
        }
    };
    const refresh = (frame = false) => {
        dirty = true;
        redraw ||= frame;
        if (notifying)
            return;
        notifying = true;
        try {
            let iterations = 0;
            while (dirty) {
                dirty = false;
                const draw = redraw;
                redraw = false;
                const next = !ended &&
                    !host.hidden() &&
                    [...owners].some((owner) => !blocked(owner) && [...owner.entries].some((entry) => entry.running()));
                if (next !== active) {
                    active = next;
                    invoke(() => adapter.change(next));
                }
                if (draw && !host.hidden())
                    invoke(() => adapter.redraw());
                if (++iterations > 100) {
                    dirty = false;
                    redraw = false;
                    host.error(new Error(process.env.NODE_ENV !== 'production' ? 'Reentrant renderer activity did not settle.' : joltErrorCode("JXYC469")));
                }
            }
        }
        finally {
            notifying = false;
            releaseHost();
        }
    };
    const make = (parent) => {
        const owner = {
            parent,
            entries: new Set(),
            children: new Set(),
            paused: false,
            disposed: false,
        };
        owners.add(owner);
        parent?.children.add(owner);
        const alive = () => {
            if (ended || owner.disposed)
                throw new Error(process.env.NODE_ENV !== 'production' ? 'Render activity owner is disposed.' : joltErrorCode("JXH1538"));
        };
        const add = (running, animation) => {
            alive();
            if (count >= 4096)
                throw new RangeError(process.env.NODE_ENV !== 'production' ? 'Rendering activity is limited to 4096 observations/tokens.' : joltErrorCode("JQ99HSQ"));
            const entry = {
                running,
                animation,
                off: () => { },
                release: () => {
                    if (!owner.entries.delete(entry))
                        return;
                    count--;
                    clearEntry(entry);
                    refresh(true);
                },
            };
            owner.entries.add(entry);
            count++;
            return entry;
        };
        const destroy = (target) => {
            if (target.disposed)
                return;
            target.disposed = true;
            for (const child of [...target.children])
                destroy(child);
            for (const entry of [...target.entries]) {
                target.entries.delete(entry);
                count--;
                clearEntry(entry);
            }
            target.parent?.children.delete(target);
            owners.delete(target);
        };
        return {
            get active() {
                return !ended && !host.hidden() && demand(owner);
            },
            get disposed() {
                return owner.disposed;
            },
            get suspended() {
                return host.hidden() || blocked(owner);
            },
            get size() {
                return owner.entries.size;
            },
            track(animation) {
                alive();
                const previous = [...owner.entries].find((entry) => entry.animation === animation);
                if (previous)
                    return previous.release;
                const source = playbackSource(animation); // Reject unknown clocks before changing activity.
                const state = source.read();
                if (state.settled)
                    return () => { };
                const entry = add(() => {
                    const state = source.read();
                    return state.ready && !state.paused && !state.settled;
                }, animation);
                const change = () => {
                    if (source.read().settled)
                        entry.release();
                    else
                        refresh(true);
                };
                const unsubscribe = source.subscribe(change);
                let settle = entry.release;
                entry.off = () => {
                    unsubscribe();
                    settle = undefined;
                };
                // Some clocks notify settlement through a promise only.
                void animation.finished.then(() => settle?.(), () => settle?.());
                refresh(true);
                return entry.release;
            },
            hold() {
                const entry = add(() => true);
                refresh(true);
                return entry.release;
            },
            scope() {
                alive();
                return make(owner);
            },
            suspend() {
                if (owner.disposed || owner.paused)
                    return;
                owner.paused = true;
                refresh(true);
            },
            resume() {
                if (owner.disposed || !owner.paused)
                    return;
                owner.paused = false;
                refresh(true);
            },
            dispose() {
                if (owner.disposed)
                    return;
                destroy(owner);
                if (!parent) {
                    ended = true;
                    unwatch();
                    adapters.delete(adapter);
                }
                if (!parent)
                    host.disposed?.();
                refresh(true);
            },
        };
    };
    adapters.add(adapter);
    const root = make();
    try {
        unwatch = host.visibility(() => refresh(true));
    }
    catch (error) {
        root.dispose();
        throw error;
    }
    return root;
}
import { errorCode as joltErrorCode } from './error-code.js'
//# sourceMappingURL=render-activity.js.map