import { setArrival, setArrivalTiming } from '../core/arrival.js';
import { presets as builtins } from '../core/presets.js';
import { attach } from './context.js';
import { compile, expand, needsEngine } from './interpreter/compile.js';
import { createPlayer } from './interpreter/player.js';
import { createWebScope } from './scope.js';
function validate(options, current) {
    if (!options || typeof options !== 'object')
        throw new TypeError(process.env.NODE_ENV !== 'production' ? 'Expected runtime options.' : joltErrorCode("JVGFL3B"));
    const timeScale = options.timeScale ?? current.timeScale, reducedMotion = options.reducedMotion ?? current.reducedMotion;
    if (!Number.isFinite(timeScale) || timeScale <= 0)
        throw new RangeError(process.env.NODE_ENV !== 'production' ? 'timeScale must be positive and finite.' : joltErrorCode("JPEPOXD"));
    if (!['user', 'always', 'never'].includes(reducedMotion))
        throw new TypeError(process.env.NODE_ENV !== 'production' ? 'Invalid reduced-motion policy.' : joltErrorCode("J0GRMSN"));
    return { timeScale, reducedMotion };
}
/**
 * The Web core: finite playback, springs, interruption with velocity, stagger,
 * sequences and ownership, interpreted from #630 motion descriptions. A feature
 * entry attaches the full engine the first time it needs one.
 */
export function createCoreRuntime(document, options = {}) {
    const view = document?.defaultView;
    if (!view)
        throw new TypeError(process.env.NODE_ENV !== 'production' ? 'A live document is required to create the Web runtime.' : joltErrorCode("JA3V0KY"));
    if (!view.Animation || !document.timeline)
        throw new Error(process.env.NODE_ENV !== 'production' ? 'Web Animations API is required.' : joltErrorCode("JWJZ5WL"));
    const player = createPlayer(document);
    const state = {
        document,
        settings: { ...validate(options, { timeScale: 1, reducedMotion: 'user' }) },
        presets: new Map(),
        player,
        handles: new Map(),
        leases: new Set(),
        cleanups: new Set(),
        releases: new Set(),
        play,
        assert: () => {
            if (disposed)
                throw new Error(process.env.NODE_ENV !== 'production' ? 'The Web runtime is disposed.' : joltErrorCode("J2OLFTD"));
        },
        disposed: () => disposed,
        check(target, animation, options) {
            if (isValue(target))
                needsEngine('A motion value step');
            targets(target);
            compile(animation, options, presets);
        },
    };
    if (options.maxKeyframes !== undefined) {
        if (!Number.isSafeInteger(options.maxKeyframes) ||
            options.maxKeyframes < 2 ||
            options.maxKeyframes > 60001)
            throw new RangeError(process.env.NODE_ENV !== 'production' ? 'maxKeyframes must be an integer from 2 to 60001.' : joltErrorCode("JFSNVYN"));
        state.settings.maxKeyframes = options.maxKeyframes;
    }
    const host = { core: state };
    const presets = new Map(Object.entries(builtins));
    const query = view.matchMedia('(prefers-reduced-motion: reduce)');
    const listeners = new Map();
    const owners = new WeakMap();
    const scopes = new Set();
    let disposed = false;
    const effective = () => state.settings.reducedMotion === 'always' ||
        (state.settings.reducedMotion === 'user' && query.matches);
    let reported = effective(), frame = 0;
    const reduced = () => {
        const value = effective();
        if (value !== reported && !frame)
            frame = view.requestAnimationFrame(changed);
        return value;
    };
    const changed = () => {
        view.cancelAnimationFrame(frame);
        frame = 0;
        const next = (reported = effective());
        for (const [listener] of [...listeners])
            if (listeners.get(listener) === !next) {
                listeners.set(listener, next);
                listener(next);
            }
    };
    query.addEventListener('change', changed);
    const assert = state.assert;
    const targets = (target) => {
        const list = (Array.isArray(target) ? [...target] : [target]);
        if (new Set(list).size !== list.length)
            throw new TypeError(process.env.NODE_ENV !== 'production' ? 'Duplicate animation targets are unsupported.' : joltErrorCode("JCL8IHB"));
        for (const element of list)
            if (!(element instanceof view.HTMLElement) ||
                element.ownerDocument !== document ||
                !element.isConnected)
                throw new TypeError(process.env.NODE_ENV !== 'production' ? 'Targets must be mounted HTML elements in this runtime document.' : joltErrorCode("JL4O0UL"));
        return list;
    };
    function handle(run, finished) {
        let delegate;
        let arrived;
        const arrival = new Promise((resolve) => (arrived = resolve));
        const subscribers = new Set();
        const notify = () => subscribers.forEach((callback) => callback());
        const finite = () => {
            if (!Number.isFinite(run.length))
                throw new RangeError(process.env.NODE_ENV !== 'production' ? 'Progress requires a finite animation.' : joltErrorCode("JX519IW"));
        };
        run.arrive = arrived;
        const animation = {
            finished,
            then: (fulfilled, rejected) => finished.then(fulfilled, rejected),
            ready: Promise.resolve(),
            get duration() {
                return delegate ? delegate.duration : run.length;
            },
            get paused() {
                return delegate ? delegate.paused : run.held !== undefined && !run.settled;
            },
            get progress() {
                if (delegate)
                    return delegate.progress;
                finite();
                if (run.settled && !run.interrupted)
                    return 1;
                return run.length
                    ? Math.min(1, Math.max(0, player.runTime(run, player.now()) / run.length))
                    : 0;
            },
            set progress(value) {
                if (delegate)
                    delegate.progress = value;
                else {
                    finite();
                    if (!Number.isFinite(value) || value < 0 || value > 1)
                        throw new RangeError(process.env.NODE_ENV !== 'production' ? 'Progress must be between 0 and 1.' : joltErrorCode("JDIVIGO"));
                    player.seek(run, value * run.length);
                }
                notify();
            },
            pause() {
                if (delegate)
                    delegate.pause();
                else
                    player.pause(run);
                notify();
            },
            play() {
                if (delegate)
                    delegate.play();
                else
                    player.resume(run);
                notify();
            },
            stop(properties) {
                if (delegate)
                    delegate.stop(properties);
                else
                    player.stop(run, properties?.flatMap(expand));
            },
        };
        finished.then(() => {
            state.handles.delete(run);
            arrived();
        });
        setArrival(animation, arrival);
        setArrivalTiming(animation, {
            read: () => ({
                remaining: Math.max(0, run.arrival - player.runTime(run, player.now())),
                paused: run.held !== undefined,
                arrived: run.arrived,
            }),
            subscribe(callback) {
                subscribers.add(callback);
                return () => subscribers.delete(callback);
            },
        });
        state.handles.set(run, (next) => {
            delegate = next;
            void next.finished.then(run.done);
            return animation;
        });
        return animation;
    }
    function play(target, animation, options, delay = 0, layer) {
        const elements = targets(target);
        const motion = compile(animation, options, presets);
        let done;
        const finished = new Promise((resolve) => (done = resolve));
        const run = player.play(elements, motion, { delay, slowdown: 1 / state.settings.timeScale, reduced: reduced(), layer }, (completed) => done(completed));
        run.done = done;
        return handle(run, finished);
    }
    const isValue = (target) => !!target &&
        typeof target === 'object' &&
        !(target instanceof view.Node) &&
        !Array.isArray(target);
    const runtime = {
        reducedMotion() {
            assert();
            return reduced();
        },
        onReducedMotion(listener) {
            assert();
            if (typeof listener !== 'function')
                throw new TypeError(process.env.NODE_ENV !== 'production' ? 'Expected a reduced-motion listener.' : joltErrorCode("JNZHNJJ"));
            listeners.set(listener, reduced());
            return () => listeners.delete(listener);
        },
        scope(setup) {
            assert();
            if (host.engine)
                return host.engine.scope(setup);
            if (setup !== undefined && typeof setup !== 'function')
                throw new TypeError(process.env.NODE_ENV !== 'production' ? 'Expected scope setup.' : joltErrorCode("JB9COHQ"));
            const scope = createWebScope(runtime, host, owners, () => scopes.delete(scope));
            scopes.add(scope);
            try {
                const result = setup?.(scope);
                if (result && typeof result.then === 'function')
                    throw new TypeError(process.env.NODE_ENV !== 'production' ? 'Web motion setup must be synchronous.' : joltErrorCode("JHL2XC7"));
            }
            catch (error) {
                scope.dispose();
                throw error;
            }
            return scope;
        },
        animate(target, animation, options) {
            assert();
            if (host.engine)
                return host.engine.animate(target, animation, options);
            if (isValue(target) || typeof animation === 'number' || Array.isArray(animation))
                return (state.share?.valuePlayer ?? needsEngine('Animating a motion value')).animateValue(0, target, animation, options);
            return play(target, animation, options);
        },
        set(target, values) {
            assert();
            if (host.engine)
                return host.engine.set(target, values);
            if (isValue(target))
                return (state.share?.valuePlayer ?? needsEngine('Setting a motion value')).set(target, values);
            return play(target, values, { duration: 0 });
        },
        stop(target, properties, options) {
            assert();
            if (host.engine)
                return host.engine.stop(target, properties, options);
            if (isValue(target))
                return state.share?.valuePlayer?.stop(target, properties);
            for (const element of targets(target))
                player.stopElement(element, properties?.flatMap(expand));
        },
        configure(config) {
            assert();
            Object.assign(state.settings, validate(config, state.settings));
            host.engine?.configure(config);
            changed();
        },
        definePreset(name, preset) {
            assert();
            if (typeof name !== 'string' || !name)
                throw new TypeError(process.env.NODE_ENV !== 'production' ? 'A preset needs a nonempty name.' : joltErrorCode("JND1PW8"));
            if (!preset || typeof preset !== 'object')
                throw new TypeError(process.env.NODE_ENV !== 'production' ? 'Expected a preset definition.' : joltErrorCode("JY515SW"));
            const copy = structuredClone(preset);
            compile(copy.keyframes, copy.transition, presets);
            presets.set(name, copy);
            state.presets.set(name, copy);
            host.engine?.definePreset(name, preset);
        },
        refresh(target) {
            assert();
            if (host.engine)
                return host.engine.refresh(target);
            targets(target);
        },
        observeGeometry(target) {
            assert();
            if (host.engine)
                return host.engine.observeGeometry(target);
            targets(target);
            const lease = { target };
            state.leases.add(lease);
            return {
                dispose() {
                    state.leases.delete(lease);
                    lease.binding?.dispose();
                },
            };
        },
        release(target) {
            player.release(target);
            state.releases.forEach((release) => release(target));
            host.engine?.release(target);
        },
        dispose() {
            if (disposed)
                return;
            for (const scope of [...scopes])
                scope.dispose();
            for (const cleanup of [...state.cleanups])
                cleanup();
            for (const element of [...player.surfaces.keys()])
                player.release(element);
            host.engine?.dispose();
            disposed = true;
            listeners.clear();
            view.cancelAnimationFrame(frame);
            query.removeEventListener('change', changed);
        },
    };
    state.runtime = runtime;
    attach(runtime, host);
    return runtime;
}
import { errorCode as joltErrorCode } from '../core/error-code.js'
//# sourceMappingURL=core.js.map