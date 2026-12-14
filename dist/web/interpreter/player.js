import { staggerDelay } from '../../core/stagger.js';
import { curveOf, length, merged, segment } from './curve.js';
export const transforms = [
    'x',
    'y',
    'rotate',
    'rotateY',
    'rotateX',
    'scaleX',
    'scaleY',
];
export const isTransform = (property) => transforms.includes(property);
export const groupOf = (property) => isTransform(property) ? 'transform' : property;
const STEP = 1000 / 60;
const unit = (property) => /^(opacity|scale)/.test(property) ? '' : /^rotate/.test(property) ? 'deg' : 'px';
export const cssValue = (property, value) => typeof value === 'number' ? value + unit(property) : value;
export const cssName = (property) => property.replace(/[A-Z]/g, (letter) => '-' + letter.toLowerCase());
function mix(property, a, b, f) {
    if (typeof a === 'number' && typeof b === 'number')
        return a + (b - a) * f;
    if (a === b || !f)
        return a;
    if (f === 1)
        return b;
    return /olor/.test(property)
        ? `color-mix(in oklab, ${b} ${Math.min(100, Math.max(0, f * 100))}%, ${a})`
        : `calc(${cssValue(property, a)} * ${1 - f} + ${cssValue(property, b)} * ${f})`;
}
/**
 * Colors in a non-legacy form, so the browser interpolates them in premultiplied
 * OKLab like the engine and native platforms, rather than in gamma-encoded sRGB.
 */
const paint = (property, value) => /olor/.test(property) ? `color-mix(in oklab, ${value}, ${value})` : value;
function valueOf(property, segment, time) {
    if (segment.at)
        return segment.at(time);
    const { frames } = segment;
    const position = segment.progress(time) * (frames.length - 1);
    const index = Math.min(frames.length - 2, Math.max(0, Math.floor(position)));
    return mix(property, frames[index], frames[index + 1], position - index);
}
/** Scale and opacity layers multiply the base value; the others add to it. */
const neutral = (property) => +/^(opacity|scale)/.test(property);
const keyOf = (property, layer) => layer ? property + ' ' + layer : property;
const runTime = (run, time) => run.held ?? time - run.origin;
export function createPlayer(document) {
    const view = document.defaultView;
    const surfaces = new Map();
    const now = () => view.performance.now();
    function surfaceOf(element) {
        let surface = surfaces.get(element);
        if (!surface) {
            const transform = view.getComputedStyle(element).transform;
            surface = {
                element,
                channels: new Map(),
                animations: new Map(),
                baseline: transform === 'none' ? '' : transform,
                original: new Map(),
            };
            surfaces.set(element, surface);
        }
        return surface;
    }
    function channelOf(surface, property, layer) {
        const key = keyOf(property, layer);
        let channel = surface.channels.get(key);
        if (!channel) {
            if (layer)
                channelOf(surface, property);
            const computed = view
                .getComputedStyle(surface.element)
                .getPropertyValue(cssName(property));
            const rest = layer || isTransform(property)
                ? neutral(property)
                : /olor/.test(property)
                    ? computed
                    : parseFloat(computed) || 0;
            surface.channels.set(key, (channel = { property, layer, lives: [], rest }));
        }
        return channel;
    }
    function valueAt(surface, property, time, layer) {
        const channel = surface.channels.get(keyOf(property, layer));
        let live;
        for (const candidate of channel?.lives ?? [])
            if (runTime(candidate.run, time) >= candidate.segment.start)
                live = candidate;
        // Before its delay ends, a motion holds its first frame, as its effect fills backwards.
        live ??= channel?.lives[0];
        if (!live)
            return {
                value: channel?.source?.get() ?? channel?.rest ?? +property.startsWith('scale'),
                speed: channel?.source?.getVelocity() ?? 0,
            };
        const local = Math.max(0, runTime(live.run, time) - live.segment.start);
        return {
            value: valueOf(property, live.segment, local),
            speed: local < length(live.segment) ? (live.segment.speed?.(local) ?? 0) : 0,
        };
    }
    function arrive(run) {
        if (run.arrived)
            return;
        run.arrived = true;
        run.arrive?.();
    }
    function settle(run) {
        if (run.lives.size || run.settled)
            return;
        run.held ??= runTime(run, now());
        run.settled = true;
        clearTimeout(run.timer);
        arrive(run);
        run.done(!run.interrupted);
    }
    function remove(live, interrupted) {
        const channel = live.surface.channels.get(keyOf(live.property, live.layer));
        channel.lives = channel.lives.filter((candidate) => candidate !== live);
        live.run.lives.delete(live);
        if (interrupted)
            live.run.interrupted = true;
        settle(live.run);
    }
    /** Retire lives that ended or that a later life replaced. */
    function prune(surface, time) {
        for (const channel of surface.channels.values()) {
            const started = channel.lives.map((live) => runTime(live.run, time) >= live.segment.start);
            for (const [index, live] of [...channel.lives].entries()) {
                if (started.slice(index + 1).some(Boolean))
                    remove(live, true);
                else if (live.run.held === undefined &&
                    runTime(live.run, time) - live.segment.start >= length(live.segment)) {
                    channel.rest = valueAt(surface, channel.property, time, channel.layer).value;
                    remove(live, false);
                }
            }
        }
    }
    function pose(surface, value, depth) {
        const [x, y, rotate, rotateY, rotateX, scaleX, scaleY] = transforms.map((property) => cssValue(property, value(property)));
        return `${surface.baseline} translate(${x}, ${y}) rotate(${rotate})${depth ? ` rotateY(${rotateY}) rotateX(${rotateX})` : ''} scale(${scaleX}, ${scaleY})`.trim();
    }
    function composed(surface, property, time, value = valueAt(surface, property, time).value) {
        for (const channel of surface.channels.values())
            if (channel.layer && channel.property === property) {
                const layer = valueAt(surface, property, time, channel.layer).value;
                value = neutral(property) ? value * layer : value + layer;
            }
        return value;
    }
    function css(surface, group, time, depth) {
        return group === 'transform'
            ? pose(surface, (property) => composed(surface, property, time), depth)
            : String(cssValue(group, composed(surface, group, time)));
    }
    function write(surface, group, value) {
        const name = cssName(group), style = surface.element.style;
        if (!surface.original.has(name))
            surface.original.set(name, style.getPropertyValue(name));
        style.setProperty(name, value);
    }
    function render(surface, group) {
        const time = now();
        prune(surface, time);
        surface.animations.get(group)?.cancel();
        surface.animations.delete(group);
        const channels = [...surface.channels.values()].filter((channel) => groupOf(channel.property) === group);
        const lives = channels.flatMap((channel) => channel.lives);
        const depth = group === 'transform' &&
            channels.some((channel) => /^rotate[XY]/.test(channel.property) && (channel.lives.length || channel.rest));
        const name = group;
        const first = lives[0];
        const moving = lives.filter((live) => live.run.held === undefined);
        if (channels.some((channel) => channel.source))
            return bound(surface, group, depth, moving.length > 0);
        if (!first || !moving.length) {
            write(surface, group, css(surface, group, time, depth));
            return;
        }
        const timing = (live) => {
            const { start, duration, repeat, alternate, offsets, easings } = live.segment;
            return [start, duration, repeat, alternate, offsets, easings].join();
        };
        let keyframes;
        let options;
        let startTime = first.run.origin;
        if (lives.every((live) => live.run === first.run && timing(live) === timing(first)) &&
            channels.every((channel) => !channel.layer && channel.lives.length <= 1) &&
            first.run.held === undefined) {
            const { segment } = first;
            const frame = (property, index) => lives.find((live) => live.property === property)?.segment.frames[index] ??
                valueAt(surface, property, time).value;
            keyframes = segment.offsets.map((offset, index) => ({
                [name]: group === 'transform'
                    ? pose(surface, (property) => frame(property, index), depth)
                    : paint(group, String(cssValue(group, segment.frames[index]))),
                offset,
                easing: segment.easings[index] ?? 'linear',
            }));
            options = {
                delay: segment.start,
                duration: segment.duration,
                iterations: segment.repeat + 1,
                direction: segment.alternate ? 'alternate' : 'normal',
            };
        }
        else {
            const ends = moving.map((live) => live.run.origin + live.segment.start + length(live.segment));
            const finite = ends.filter(Number.isFinite);
            const end = finite.length < ends.length ? time + 2000 : Math.max(time, ...finite);
            const span = end - time;
            const count = Math.max(1, Math.min(600, Math.ceil(span / STEP)));
            keyframes = Array.from({ length: count + 1 }, (_, index) => ({
                [name]: paint(group, css(surface, group, time + (index / count) * span, depth)),
                offset: index / count,
            }));
            options = { duration: span };
            startTime = time;
        }
        const animation = surface.element.animate(keyframes, { ...options, fill: 'both' });
        animation.startTime = startTime;
        surface.animations.set(group, animation);
        animation.finished.then(() => {
            if (surface.animations.get(group) !== animation || gone(surface))
                return;
            const at = now();
            prune(surface, at);
            if (channels.some((channel) => channel.lives.length))
                render(surface, group);
            else {
                write(surface, group, css(surface, group, at, depth));
                surface.animations.delete(group);
                animation.cancel();
            }
        }, () => { });
    }
    function refresh(lives) {
        const groups = new Map();
        for (const live of lives) {
            const set = groups.get(live.surface) ?? new Set();
            groups.set(live.surface, set.add(groupOf(live.property)));
        }
        for (const [surface, set] of groups)
            for (const group of set)
                render(surface, group);
    }
    const groups = (surface) => new Set([...surface.channels.values()]
        .filter((channel) => channel.lives.length)
        .map((channel) => groupOf(channel.property)));
    function arm(run) {
        clearTimeout(run.timer);
        if (run.settled || run.held !== undefined)
            return;
        const time = runTime(run, now());
        if (time >= run.arrival)
            arrive(run);
        const next = run.arrived ? run.length : run.arrival;
        if (Number.isFinite(next))
            run.timer = setTimeout(() => {
                for (const surface of new Set([...run.lives].map((live) => live.surface))) {
                    if (gone(surface))
                        continue;
                    const busy = groups(surface);
                    prune(surface, now());
                    const still = groups(surface);
                    // Settle on the timer, not on the next frame, so a resolved handle reads the end.
                    for (const group of busy)
                        if (!still.has(group))
                            render(surface, group);
                }
                arm(run);
            }, Math.max(0, next - time) + 1);
    }
    /** Stop lives where they are; their values become the rest. */
    function halt(lives) {
        const time = now();
        for (const live of lives) {
            const channel = live.surface.channels.get(keyOf(live.property, live.layer));
            if (!channel?.lives.includes(live))
                continue;
            channel.rest = valueAt(live.surface, live.property, time, live.layer).value;
            remove(live, true);
        }
        refresh(lives);
    }
    function play(elements, motion, options, done) {
        const { curves = {}, slowdown = 1, layer } = options;
        const base = curveOf(motion.transition, curves);
        const time = now();
        const run = {
            origin: time,
            length: 0,
            arrival: 0,
            arrived: false,
            lives: new Set(),
            interrupted: false,
            settled: false,
            done,
        };
        const created = [];
        for (const surface of [...surfaces.values()])
            gone(surface);
        elements.forEach((element, index) => {
            const surface = surfaceOf(element);
            const stagger = motion.stagger;
            const offset = (options.delay ?? 0) +
                staggerDelay(stagger, index, elements.length) * slowdown;
            for (const [property, value] of Object.entries(motion.keyframes)) {
                const override = motion.properties?.[property];
                const curve = merged(base, override ? curveOf(override, curves) : undefined);
                const start = offset + (curve.delay ?? 0) * slowdown;
                const channel = channelOf(surface, property, layer);
                const current = valueAt(surface, property, time + start, layer);
                if (!start)
                    for (const live of [...channel.lives])
                        remove(live, true);
                const frames = [];
                for (const [i, frame] of (Array.isArray(value) ? value : [null, value]).entries())
                    frames.push(frame === null
                        ? i
                            ? frames[i - 1]
                            : current.value
                        : motion.relative &&
                            typeof frame === 'number' &&
                            typeof current.value === 'number'
                            ? current.value + frame
                            : frame);
                if (channel.source)
                    taken(surface, channel);
                const live = {
                    run,
                    surface,
                    property,
                    layer,
                    curve,
                    segment: segment(property, options.reduced && isTransform(property) ? { duration: 0 } : curve, frames, start, current.speed, slowdown),
                };
                channel.lives.push(live);
                run.lives.add(live);
                created.push(live);
                run.length = Math.max(run.length, start + length(live.segment));
                run.arrival = Math.max(run.arrival, start + live.segment.arrival);
            }
        });
        refresh(created);
        arm(run);
        settle(run);
        return run;
    }
    function pause(run) {
        if (run.settled || run.held !== undefined)
            return;
        run.held = now() - run.origin;
        arm(run);
        refresh(run.lives);
    }
    function resume(run) {
        if (run.settled || run.held === undefined)
            return;
        run.origin = now() - run.held;
        run.held = undefined;
        arm(run);
        refresh(run.lives);
    }
    function seek(run, time) {
        if (run.settled)
            return;
        if (run.held !== undefined)
            run.held = time;
        else
            run.origin = now() - time;
        arm(run);
        refresh(run.lives);
    }
    function stop(run, properties) {
        halt([...run.lives].filter((live) => !properties || properties.includes(live.property)));
    }
    function stopElement(element, properties) {
        const surface = surfaces.get(element);
        if (!surface)
            return;
        const channels = [...surface.channels.values()].filter((channel) => !channel.layer && (!properties || properties.includes(channel.property)));
        for (const channel of channels)
            if (channel.source)
                taken(surface, channel);
        halt(channels.flatMap((channel) => channel.lives));
    }
    /** Release a surface whose element left the document. */
    const gone = (surface) => !surface.element.isConnected && (release(surface.element), true);
    /**
     * Cancel every effect and put the element's own inline styles back. A silent
     * release leaves the runs unsettled, for the full engine to continue them.
     */
    function release(element, silent = false) {
        const surface = surfaces.get(element);
        if (!surface)
            return;
        surfaces.delete(element);
        for (const channel of surface.channels.values())
            for (const live of channel.lives)
                if (!silent)
                    remove(live, true);
                else if (live.run.lives.delete(live) && !live.run.lives.size) {
                    live.run.settled = true;
                    clearTimeout(live.run.timer);
                }
        for (const animation of surface.animations.values())
            animation.cancel();
        for (const [name, value] of surface.original)
            element.style.setProperty(name, value);
    }
    let bound, taken;
    return {
        /**
         * Let bound values into the player. `install` receives its internals and returns
         * how to write a group with a bound channel, and what to do when playback or
         * `stop()` takes one.
         */
        extend(install) {
            ;
            [bound, taken] = install([
                surfaceOf,
                channelOf,
                composed,
                css,
                pose,
                write,
                render,
                halt,
            ]);
        },
        now,
        surfaces,
        play,
        pause,
        resume,
        seek,
        stop,
        stopElement,
        release,
        valueAt,
        runTime,
        settle,
    };
}
//# sourceMappingURL=player.js.map