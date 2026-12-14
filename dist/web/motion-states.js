import { curveKeys, normalize, timingFor } from '../core/state-transition.js';
import { keyframeProperties } from './properties.js';
/** Named transitions retain only their own handles, including when refs change. */
export function createMotionStates(targets, definitions, options, host) {
    if (!targets ||
        typeof targets !== 'object' ||
        Array.isArray(targets) ||
        !definitions ||
        typeof definitions !== 'object' ||
        Array.isArray(definitions))
        throw new TypeError(process.env.NODE_ENV !== 'production' ? 'Expected named motion targets and states.' : joltErrorCode("JB82L69"));
    if (!options ||
        typeof options !== 'object' ||
        Object.keys(options).some((k) => k !== 'transition' && k !== 'scope'))
        throw new TypeError(process.env.NODE_ENV !== 'production' ? 'Invalid motionStates options.' : joltErrorCode("JB8F1H8"));
    const views = new Map(Object.entries(targets));
    for (const [key, view] of views) {
        if (curveKeys.has(key))
            throw new TypeError(process.env.NODE_ENV !== 'production' ? `A motion target cannot be named "${key}", like a transition option.` : joltErrorCode("JLO28VQ"));
        if (view !== null)
            host.validateTarget(view);
    }
    const assigned = [...views.values()].filter(Boolean);
    if (new Set(assigned).size !== assigned.length)
        throw new TypeError(process.env.NODE_ENV !== 'production' ? 'Motion state targets must be distinct.' : joltErrorCode("JWUW7KK"));
    const defaults = normalize(options.transition, views);
    const states = new Map();
    for (const [name, state] of Object.entries(definitions)) {
        if (!state || typeof state !== 'object' || Array.isArray(state))
            throw new TypeError(process.env.NODE_ENV !== 'production' ? `Invalid motion state "${name}".` : joltErrorCode("JM41OHL"));
        const rows = new Map();
        for (const [slot, input] of Object.entries(state)) {
            if (!views.has(slot))
                throw new TypeError(process.env.NODE_ENV !== 'production' ? `Unknown motion target "${slot}".` : joltErrorCode("J7W5IQQ"));
            if (!input || typeof input !== 'object' || Array.isArray(input))
                throw new TypeError(process.env.NODE_ENV !== 'production' ? 'Motion states require endpoint values.' : joltErrorCode("J5478TD"));
            const frames = {};
            for (const [property, value] of Object.entries(input)) {
                if (value === undefined)
                    continue;
                if (!keyframeProperties.includes(property) ||
                    (typeof value !== 'string' &&
                        (typeof value !== 'number' || !Number.isFinite(value))))
                    throw new TypeError(process.env.NODE_ENV !== 'production' ? `Invalid motion state endpoint "${property}".` : joltErrorCode("JO3P8F4"));
                Object.assign(frames, { [property]: value });
            }
            host.prepare(views.get(slot), frames, timingFor(defaults, slot));
            rows.set(slot, frames);
        }
        states.set(name, rows);
    }
    let current, settled, disposed = false, paused = false;
    let active;
    const refs = new Map();
    const assert = () => {
        host.assert();
        if (disposed)
            throw new Error(process.env.NODE_ENV !== 'production' ? 'Motion states controller is disposed.' : joltErrorCode("JAYQTDS"));
    };
    const check = (run) => {
        if (run.done || run.children.size)
            return;
        run.done = true;
        const success = run.completed && active === run && !disposed;
        if (active === run) {
            active = undefined;
            if (success)
                settled = current;
        }
        run.finish(success);
    };
    const join = (run, slot, child) => {
        run.children.set(slot, child);
        if (paused)
            child.pause();
        void child.finished.then((result) => {
            if (run.children.get(slot) !== child || run.done)
                return;
            run.children.delete(slot);
            run.completed &&= result;
            check(run);
        }, () => {
            if (run.children.get(slot) !== child || run.done)
                return;
            run.children.delete(slot);
            run.completed = false;
            check(run);
        });
    };
    const controller = {
        get current() {
            return current;
        },
        get settled() {
            return settled;
        },
        get paused() {
            return paused;
        },
        get disposed() {
            return disposed;
        },
        to(name, transition) {
            assert();
            const rows = states.get(name);
            if (!rows)
                throw new TypeError(process.env.NODE_ENV !== 'production' ? `Unknown motion state "${name}".` : joltErrorCode("JIROHJG"));
            const timing = normalize(transition, views, defaults);
            // Compile the entire next state before the first ownership change.
            const prepared = [...rows].map(([slot, frames]) => ({
                slot,
                start: host.prepare(views.get(slot), frames, timingFor(timing, slot)),
            }));
            const previous = active;
            let finish;
            const finished = new Promise((resolve) => {
                finish = resolve;
            });
            const run = {
                children: new Map(),
                timing,
                completed: true,
                done: false,
                finish,
                handle: {
                    finished,
                    stop() {
                        if (run.done)
                            return;
                        run.done = true;
                        if (active === run)
                            active = undefined;
                        for (const child of run.children.values())
                            child.stop();
                        run.children.clear();
                        finish(false);
                    },
                    then: (resolve, reject) => finished.then(resolve, reject),
                },
            };
            try {
                for (const { slot, start } of prepared)
                    if (views.get(slot))
                        join(run, slot, start());
            }
            catch (error) {
                run.handle.stop();
                previous?.handle.stop();
                throw error;
            }
            active = run;
            current = name;
            previous?.handle.stop();
            queueMicrotask(() => check(run));
            return run.handle;
        },
        attach(slot, view) {
            assert();
            if (!views.has(slot))
                throw new TypeError(process.env.NODE_ENV !== 'production' ? `Unknown motion target "${slot}".` : joltErrorCode("J7W5IQQ"));
            if (views.get(slot) === view)
                return;
            if (view !== null) {
                host.validateTarget(view);
                for (const [other, value] of views)
                    if (other !== slot && value === view)
                        throw new TypeError(process.env.NODE_ENV !== 'production' ? 'Motion state targets must be distinct.' : joltErrorCode("JWUW7KK"));
                for (const rows of states.values())
                    if (rows.has(slot))
                        host.prepare(view, rows.get(slot), timingFor(defaults, slot));
            }
            const frames = current === undefined ? undefined : states.get(current).get(slot);
            const run = active;
            const start = view && frames && run
                ? host.prepare(view, frames, timingFor(run.timing, slot))
                : undefined;
            const replacement = start?.();
            if (replacement && paused)
                replacement.pause();
            const old = run?.children.get(slot);
            run?.children.delete(slot);
            views.set(slot, view);
            if (run && replacement)
                join(run, slot, replacement);
            old?.stop();
            if (view && frames && !run)
                host.set(view, frames);
            if (run)
                queueMicrotask(() => check(run));
        },
        ref(slot) {
            assert();
            if (!views.has(slot))
                throw new TypeError(process.env.NODE_ENV !== 'production' ? `Unknown motion target "${slot}".` : joltErrorCode("J7W5IQQ"));
            let callback = refs.get(slot);
            if (!callback) {
                callback = (view) => {
                    if (!disposed)
                        controller.attach(slot, view);
                };
                refs.set(slot, callback);
            }
            return callback;
        },
        pause() {
            if (disposed || paused)
                return;
            paused = true;
            for (const child of active?.children.values() ?? [])
                child.pause();
        },
        play() {
            if (disposed || !paused)
                return;
            paused = false;
            for (const child of active?.children.values() ?? [])
                child.play();
        },
        stop() {
            active?.handle.stop();
        },
        dispose() {
            if (disposed)
                return;
            disposed = true;
            controller.stop();
            refs.clear();
            views.clear();
            host.forget();
        },
    };
    if (options.scope) {
        try {
            options.scope.add(controller);
        }
        catch (error) {
            controller.dispose();
            throw error;
        }
    }
    return controller;
}
import { errorCode as joltErrorCode } from '../core/error-code.js'
//# sourceMappingURL=motion-states.js.map