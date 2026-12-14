import { arrivalOf, setArrival } from '../core/arrival.js';
import { playbackSource, registerPlayback } from '../core/playback.js';
import { compile } from './interpreter/compile.js';
import { isSpring, length, segment } from './interpreter/curve.js';
const timing = [
    'type',
    'duration',
    'ease',
    'times',
    'easeTrack',
    'stiffness',
    'damping',
    'mass',
    'bounce',
    'velocity',
    'delay',
    'repeat',
    'repeatType',
    'repeatDelay',
    'acceleration',
    'restitution',
    'layer',
];
/**
 * Motion values in `animate()` on the core, on the interpreter's curves. The
 * engine installs its own value playback with a feature that needs it, and the
 * values playing here move to it then.
 */
export function createValuePlayer(host) {
    const { scheduler, nodes } = host.share;
    const view = host.document.defaultView;
    const now = () => view.performance.now();
    const states = new Map();
    const time = (play, at = now()) => play.held ?? at - play.origin;
    const sample = (play, at) => {
        const local = Math.max(0, time(play, at) - play.segment.start);
        return {
            value: play.base + play.segment.at(local) / play.k,
            velocity: play.held === undefined && local < length(play.segment)
                ? play.segment.speed(local) / play.k
                : 0,
        };
    };
    const read = (state, at = now()) => {
        let value = 0, velocity = 0, moving = false;
        for (const [key, rest] of state.rests)
            if (!state.plays.has(key))
                value += rest;
        for (const play of state.plays.values()) {
            const current = sample(play, at);
            value += current.value;
            velocity += current.velocity;
            moving ||= play.held === undefined;
        }
        return { value, velocity, moving };
    };
    const write = (state) => {
        const current = read(state);
        state.node.writeSample(current.value, current.velocity);
    };
    const task = {
        update: () => {
            for (const state of states.values())
                write(state);
            return running();
        },
    };
    const running = () => [...states.values()].some((state) => state.node.observed &&
        [...state.plays.values()].some((play) => play.held === undefined));
    const schedule = () => (running() ? scheduler.add(task) : scheduler.remove(task));
    const mutable = (target) => {
        const node = nodes.get(target);
        if (!node || !('playback' in node) || node.disposed)
            throw new TypeError(process.env.NODE_ENV !== 'production' ? 'Expected a live mutable motion value owned by this runtime.' : joltErrorCode("J4MIKMN"));
        return node;
    };
    const plan = (options = {}) => {
        if (typeof options === 'string')
            return { curve: options };
        if (!options ||
            typeof options !== 'object' ||
            Array.isArray(options) ||
            Object.keys(options).some((key) => !timing.includes(key)))
            throw new TypeError(process.env.NODE_ENV !== 'production' ? 'Motion value options describe one numeric track.' : joltErrorCode("J4WC7YL"));
        const { layer, ...curve } = options;
        if (layer !== undefined &&
            (typeof layer !== 'string' || !layer || layer.startsWith('jolt:')))
            throw new TypeError(process.env.NODE_ENV !== 'production' ? 'A value layer requires a nonempty, nonreserved name.' : joltErrorCode("JDX2XZV"));
        return { layer: layer, curve };
    };
    const track = (frames, options, from, velocity) => {
        const { layer, curve: given } = plan(options);
        const curve = compile({ x: 0 }, given, new Map())
            .transition;
        if (typeof frames !== 'number' && !Array.isArray(frames))
            throw new TypeError(process.env.NODE_ENV !== 'production' ? 'Expected numeric keyframes.' : joltErrorCode("JZHYWRZ"));
        const values = (typeof frames === 'number' ? [null, frames] : [...frames]).map((v) => v === null ? from : v);
        if (values.length < 2)
            values.unshift(from);
        if (values.some((v) => typeof v !== 'number' || !Number.isFinite(v)))
            throw new TypeError(process.env.NODE_ENV !== 'production' ? 'Expected finite numeric keyframes.' : joltErrorCode("JHQKWZ4"));
        const spring = isSpring(curve, 'x', values.length), explicit = curve.velocity;
        const launch = spring ? (explicit ?? velocity) : 0;
        const base = Math.min(...values), range = Math.max(...values) - base;
        const k = 125 / (range || Math.max(1, Math.abs(launch)));
        const slowdown = 1 / host.timeScale();
        const instant = !range && !launch;
        const result = segment('x', instant
            ? { duration: 0 }
            : explicit === undefined
                ? curve
                : { ...curve, velocity: explicit * k }, values.map((v) => (v - base) * k), instant ? 0 : (curve.delay ?? 0) * slowdown, spring && explicit === undefined ? velocity * k : 0, slowdown);
        return { layer, curve, segment: result, base, k };
    };
    function stateOf(node, target) {
        let state = states.get(node);
        if (!state) {
            const created = {
                node,
                target,
                plays: new Map(),
                rests: new Map([['', node.get()]]),
                cancel: () => reset(node),
            };
            states.set(node, (state = created));
            node.claimWriter(created.cancel);
            node.playback(() => read(created), schedule);
        }
        return state;
    }
    function finish(state, play, completed) {
        if (play.settled)
            return;
        const { value } = sample(play);
        play.held ??= time(play);
        play.settled = true;
        play.completed = completed;
        clearTimeout(play.timer);
        state.plays.delete(play.layer);
        if (completed || !play.layer)
            state.rests.set(play.layer, value);
        else
            state.rests.delete(play.layer);
        write(state);
        play.arrived();
        play.done(completed);
        play.notify?.();
    }
    function arm(state, play) {
        clearTimeout(play.timer);
        if (play.settled || play.held !== undefined)
            return;
        const at = time(play);
        if (at >= play.arrival)
            play.arrived();
        if (at >= play.end)
            return finish(state, play, true);
        if (Number.isFinite(play.end))
            play.timer = setTimeout(() => arm(state, play), (at < play.arrival ? play.arrival : play.end) - at + 1);
    }
    function reset(node, layer) {
        const state = states.get(node);
        if (!state)
            return;
        const current = read(state);
        if (layer !== undefined) {
            if (!layer)
                throw new TypeError(process.env.NODE_ENV !== 'production' ? 'A layer needs a nonempty name.' : joltErrorCode("JC7D3H2"));
            const play = state.plays.get(layer);
            if (play)
                finish(state, play, false);
            state.rests.delete(layer);
            write(state);
        }
        else {
            for (const play of [...state.plays.values()])
                finish(state, play, false);
            states.delete(node);
            node.releaseWriter(state.cancel);
            node.playback();
            node.writeSample(current.value, 0);
        }
        schedule();
    }
    function handleOf(state, play, finished) {
        const finite = () => {
            if (!Number.isFinite(play.end))
                throw new RangeError(process.env.NODE_ENV !== 'production' ? 'Progress requires a finite animation.' : joltErrorCode("JX519IW"));
        };
        const refresh = () => {
            arm(state, play);
            if (!play.settled)
                write(state);
            schedule();
            play.notify?.();
        };
        const handle = {
            finished,
            then: (fulfilled, rejected) => finished.then(fulfilled, rejected),
            ready: Promise.resolve(),
            get duration() {
                return play.delegate ? play.delegate.duration : play.end;
            },
            get paused() {
                return play.delegate
                    ? play.delegate.paused
                    : play.held !== undefined && !play.settled;
            },
            get progress() {
                if (play.delegate)
                    return play.delegate.progress;
                finite();
                if (play.completed)
                    return 1;
                return play.end ? Math.min(1, Math.max(0, time(play) / play.end)) : 0;
            },
            set progress(value) {
                if (play.delegate) {
                    play.delegate.progress = value;
                    return;
                }
                finite();
                if (!Number.isFinite(value) || value < 0 || value > 1)
                    throw new RangeError(process.env.NODE_ENV !== 'production' ? 'Progress must be between 0 and 1.' : joltErrorCode("JDIVIGO"));
                if (play.settled)
                    return;
                if (play.held !== undefined)
                    play.held = value * play.end;
                else
                    play.origin = now() - value * play.end;
                refresh();
            },
            pause() {
                if (play.delegate)
                    return play.delegate.pause();
                if (play.settled || play.held !== undefined)
                    return;
                play.held = time(play);
                refresh();
            },
            play() {
                if (play.delegate)
                    return play.delegate.play();
                if (play.settled || play.held === undefined)
                    return;
                play.origin = now() - play.held;
                play.held = undefined;
                refresh();
            },
            stop(properties, options) {
                if (play.delegate)
                    return play.delegate.stop(properties, options);
                if (!play.settled)
                    finish(state, play, false);
                schedule();
            },
        };
        play.notify = registerPlayback(handle, () => play.delegate
            ? playbackSource(play.delegate).read()
            : {
                time: Math.min(time(play), play.end),
                duration: play.end,
                paused: handle.paused,
                ready: true,
                settled: play.settled,
                completed: !!play.completed,
            });
        return handle;
    }
    function animateValue(_, target, frames, options) {
        host.assert();
        const node = mutable(target);
        const at = now(), existing = states.get(node), { layer } = plan(options), key = layer ?? '';
        const old = existing?.plays.get(key);
        const from = old
            ? sample(old, at)
            : { value: existing?.rests.get(key) ?? (key ? 0 : node.get()), velocity: 0 };
        const motion = track(frames, options, from.value, from.velocity);
        const state = stateOf(node, target);
        if (old)
            finish(state, old, false);
        state.rests.delete(key);
        let done, arrived;
        const finished = new Promise((resolve) => (done = resolve));
        const play = {
            layer: key,
            segment: motion.segment,
            curve: motion.curve,
            base: motion.base,
            k: motion.k,
            origin: at,
            end: motion.segment.start + length(motion.segment),
            arrival: motion.segment.start + motion.segment.arrival,
            settled: false,
            done,
            arrived: () => arrived(),
        };
        const handle = handleOf(state, play, finished);
        host.share.playbacks.add(handle);
        setArrival(handle, new Promise((resolve) => (arrived = resolve)));
        state.plays.set(key, play);
        write(state);
        schedule();
        arm(state, play);
        return handle;
    }
    return {
        animateValue,
        valueStep(_, target, frames, options) {
            track(frames, options, mutable(target).get(), 0);
            return () => animateValue(_, target, frames, options);
        },
        resetValue: (_, node, layer) => reset(node, layer),
        set(target, value) {
            const node = mutable(target);
            if (typeof value !== 'number')
                throw new TypeError(process.env.NODE_ENV !== 'production' ? 'Expected a finite numeric value.' : joltErrorCode("J9JG3LB"));
            node.set(value);
        },
        stop(target, selected) {
            const node = mutable(target);
            if (Array.isArray(selected))
                throw new TypeError(process.env.NODE_ENV !== 'production' ? 'Numeric values have named layers, not property keys.' : joltErrorCode("JVGU50P"));
            reset(node, selected?.layer);
        },
        adopt(engine, rest) {
            scheduler.remove(task);
            for (const state of [...states.values()]) {
                const at = now(), { node, target } = state;
                const moving = [...state.plays.values()];
                const base = state.plays.get('');
                states.delete(node);
                node.releaseWriter(state.cancel);
                node.playback();
                node.writeSample(base ? sample(base, at).value : state.rests.get(''), base ? sample(base, at).velocity : 0);
                for (const [layer, rest] of state.rests)
                    if (layer)
                        engine.animate(target, rest, { duration: 0, layer });
                for (const play of moving) {
                    clearTimeout(play.timer);
                    const current = sample(play, at);
                    const [frames, transition] = rest(play.segment, play.curve, time(play, at) - play.segment.start, (current.value - play.base) * play.k, current.velocity, host.timeScale());
                    const animation = engine.animate(target, frames.map((frame) => play.base + frame / play.k), { ...transition, ...(play.layer && { layer: play.layer }) });
                    if (play.held !== undefined)
                        animation.pause();
                    play.settled = true;
                    play.delegate = animation;
                    playbackSource(animation).subscribe(play.notify);
                    void animation.finished.then(play.done);
                    void arrivalOf(animation).then(play.arrived);
                }
            }
        },
    };
}
import { errorCode as joltErrorCode } from '../core/error-code.js'
//# sourceMappingURL=value-player.js.map