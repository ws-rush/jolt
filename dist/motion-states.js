import { endingValues, prepareAnimation, set, toView } from './animate.js';
import { isColorProperty } from './color.js';
import { isProperty } from './properties.js';
import { curveKeys, normalize, timingFor, } from './core/state-transition.js';
/** Coordinated named targets. Omitted properties freeze when leaving their previous state. */
export function motionStates(targets, definitions, options = {}) {
    const views = new Map(Object.entries(targets).map(([name, target]) => [
        name,
        target === null ? null : toView(target),
    ]));
    const assigned = [...views.values()].filter(Boolean);
    if (new Set(assigned).size !== assigned.length)
        throw new TypeError(process.env.NODE_ENV !== 'production' ? 'Motion state targets must refer to distinct views.' : joltErrorCode("JT4F67S"));
    for (const name of views.keys())
        if (curveKeys.has(name))
            throw new TypeError(process.env.NODE_ENV !== 'production' ? `A motion target can't be named "${name}", like a transition option.` : joltErrorCode("JR8EUI2"));
    const states = new Map();
    const defaults = normalize(options.transition, views);
    for (const [name, state] of Object.entries(definitions)) {
        if (!state || typeof state !== 'object' || Array.isArray(state))
            throw new TypeError(process.env.NODE_ENV !== 'production' ? `Invalid motion state "${name}".` : joltErrorCode("JM41OHL"));
        const rows = [];
        for (const [target, values] of Object.entries(state)) {
            if (!views.has(target))
                throw new TypeError(process.env.NODE_ENV !== 'production' ? `Unknown motion target "${target}".` : joltErrorCode("J7W5IQQ"));
            const view = views.get(target);
            if (!values || typeof values !== 'object' || Array.isArray(values))
                throw new TypeError(process.env.NODE_ENV !== 'production' ? `Invalid motion values for "${target}".` : joltErrorCode("JAJU37T"));
            const frames = {};
            for (const [property, value] of Object.entries(values)) {
                if (value === undefined)
                    continue;
                if (property !== 'scale' && !isProperty(property))
                    throw new TypeError(process.env.NODE_ENV !== 'production' ? `Invalid motion state property "${property}".` : joltErrorCode("JDMB270"));
                if (!isColorProperty(property) &&
                    (typeof value !== 'number' || !Number.isFinite(value)))
                    throw new TypeError(process.env.NODE_ENV !== 'production' ? `Motion state "${property}" requires a finite endpoint.` : joltErrorCode("JHFN4SZ"));
                if (Array.isArray(value) || value === null)
                    throw new TypeError(process.env.NODE_ENV !== 'production' ? `Motion state "${property}" requires a single endpoint.` : joltErrorCode("JFGAZP4"));
                Object.assign(frames, { [property]: value });
            }
            // Validate every definition up front without claiming any native property.
            if (view)
                prepareAnimation(view, frames, timingFor(defaults, target));
            else
                endingValues(frames, timingFor(defaults, target));
            rows.push([target, frames]);
        }
        states.set(name, rows);
    }
    let current;
    let settled;
    let disposed = false;
    let paused = false;
    let active;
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
        const finish = (result) => {
            if (run.done || run.children.get(slot) !== child)
                return;
            run.children.delete(slot);
            run.completed &&= result;
            check(run);
        };
        void child.finished.then(finish, () => finish(false));
    };
    const refs = new Map();
    const framesFor = (state, target) => state === undefined
        ? undefined
        : states.get(state).find(([slot]) => slot === target)?.[1];
    const controller = {
        get current() {
            return current;
        },
        get settled() {
            return settled;
        },
        get disposed() {
            return disposed;
        },
        get paused() {
            return paused;
        },
        to(name, transition) {
            if (disposed)
                throw new Error(process.env.NODE_ENV !== 'production' ? 'Motion states controller is disposed.' : joltErrorCode("JAYQTDS"));
            const rows = states.get(name);
            if (!rows)
                throw new TypeError(process.env.NODE_ENV !== 'production' ? `Unknown motion state "${name}".` : joltErrorCode("JIROHJG"));
            const timing = normalize(transition, views, defaults);
            const prepared = rows.flatMap(([target, frames]) => {
                const view = views.get(target);
                return view
                    ? [{ target, start: prepareAnimation(view, frames, timingFor(timing, target)) }]
                    : [];
            });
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
            // Start replacements first: the engine transfers visible position and velocity.
            try {
                for (const { target, start } of prepared)
                    join(run, target, start());
            }
            catch (error) {
                run.handle.stop();
                previous?.handle.stop();
                throw error;
            }
            active = run;
            current = name;
            previous?.handle.stop();
            void Promise.resolve().then(() => check(run));
            return run.handle;
        },
        attach(target, next) {
            if (disposed)
                throw new Error(process.env.NODE_ENV !== 'production' ? 'Motion states controller is disposed.' : joltErrorCode("JAYQTDS"));
            if (!views.has(target))
                throw new TypeError(process.env.NODE_ENV !== 'production' ? `Unknown motion target "${target}".` : joltErrorCode("J7W5IQQ"));
            const view = next === null ? null : toView(next);
            if (views.get(target) === view)
                return;
            if (view)
                for (const [other, assignedView] of views)
                    if (other !== target && assignedView === view)
                        throw new TypeError(process.env.NODE_ENV !== 'production' ? 'Motion state targets must refer to distinct views.' : joltErrorCode("JT4F67S"));
            if (view)
                for (const [, rows] of states)
                    for (const [slot, frames] of rows)
                        if (slot === target)
                            prepareAnimation(view, frames, timingFor(defaults, target));
            const frames = view ? framesFor(current, target) : undefined;
            const run = active;
            // Validate/start before retiring the previous participant, so a failed
            // replacement cannot corrupt the current transition or its completion.
            const child = view && frames && run
                ? prepareAnimation(view, frames, timingFor(run.timing, target))()
                : undefined;
            const old = run?.children.get(target);
            run?.children.delete(target);
            views.set(target, view);
            if (run && child)
                join(run, target, child);
            old?.stop();
            if (view && frames && !run)
                set(view, frames);
            if (run)
                void Promise.resolve().then(() => check(run));
        },
        ref(target) {
            let callback = refs.get(target);
            if (!callback) {
                callback = (view) => {
                    if (!disposed)
                        controller.attach(target, view);
                };
                refs.set(target, callback);
            }
            return callback;
        },
        pause() {
            if (disposed || paused)
                return;
            paused = true;
            active?.children.forEach((child) => child.pause());
        },
        play() {
            if (disposed || !paused)
                return;
            paused = false;
            active?.children.forEach((child) => child.play());
        },
        stop() {
            active?.handle.stop();
            active = undefined;
        },
        dispose() {
            if (disposed)
                return;
            disposed = true;
            controller.stop();
            refs.clear();
            views.clear();
        },
    };
    return options.scope ? options.scope.add(controller) : controller;
}
import { errorCode as joltErrorCode } from './core/error-code.js'
//# sourceMappingURL=motion-states.js.map