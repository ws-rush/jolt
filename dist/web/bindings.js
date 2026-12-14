import { bindOnEngine, rebuildOnEngine } from './engine-bindings.js';
import { expand, needsEngine, shorthands, supported } from './interpreter/compile.js';
import { cssValue, groupOf, } from './interpreter/player.js';
import { shareOf } from './value-host.js';
const registries = new WeakMap();
const onEngine = (engine, target, binding, nodes) => ({
    ...binding,
    some() {
        const surface = engine.surfaces.get(target);
        return (!!surface &&
            !surface.disposed &&
            [...surface.state.bindings.values()].some((entry) => nodes.has(entry.source)));
    },
    path: () => engine.surfaces.get(target)?.path,
    rebuild: () => rebuildOnEngine(engine, target),
    watch() { },
});
/** Throw unless `target` is a mounted element of this runtime's document. */
export function checkTarget(host, target) {
    if (host.engine)
        return host.engine.targets(target);
    const document = host.core.document;
    if (!(target instanceof document.defaultView.HTMLElement) ||
        target.ownerDocument !== document ||
        !target.isConnected)
        throw new TypeError(process.env.NODE_ENV !== 'production' ? 'Targets must be mounted HTML elements in this runtime document.' : joltErrorCode("JL4O0UL"));
}
function sample(points, time) {
    let index = 1;
    while (index < points.length - 1 && points[index].time < time)
        index++;
    const from = points[index - 1], to = points[index];
    return to.time === from.time
        ? to.value
        : from.value +
            (to.value - from.value) *
                Math.min(1, Math.max(0, (time - from.time) / (to.time - from.time)));
}
function registryOf(core, host) {
    let registry = registries.get(core);
    if (registry)
        return registry;
    const { player, document } = core;
    const view = document.defaultView;
    const share = shareOf(core, host);
    let internals;
    player.extend((given) => {
        internals = given;
        return [(...args) => bound(...args), (surface, channel) => take(surface, channel)];
    });
    const [, , composed, css, pose, write, render] = internals;
    const all = new Set();
    const wires = new Map();
    const timelines = new WeakSet();
    const dirty = new Map();
    const live = (surface) => player.surfaces.get(surface.element) === surface;
    const task = {
        write: () => {
            const batch = [...dirty];
            dirty.clear();
            for (const [surface, groups] of batch) {
                if (!live(surface))
                    continue;
                if (!surface.element.isConnected)
                    core.runtime.release(surface.element);
                else
                    for (const group of groups)
                        render(surface, group);
            }
        },
    };
    const schedule = (surface, group) => {
        dirty.set(surface, (dirty.get(surface) ?? new Set()).add(group));
        share.scheduler.add(task);
    };
    const unwire = (channel) => {
        wires.get(channel)?.cleanup?.();
        wires.delete(channel);
    };
    const changed = (surface) => {
        for (const bound of [...all])
            if (bound.surface === surface)
                bound.changed?.();
    };
    const take = (surface, channel) => {
        channel.rest = channel.source.get();
        channel.source = undefined;
        unwire(channel);
        if (live(surface))
            render(surface, groupOf(channel.property));
        changed(surface);
    };
    const end = (surface, channel, node) => {
        if (channel.source === node)
            take(surface, channel);
    };
    const scrolling = (channels) => {
        const ops = core.scrollOps;
        if (!ops ||
            !view.ScrollTimeline ||
            !view.CSS.supports('animation-range-start', '1px'))
            return;
        const natives = new Map();
        let first;
        for (const channel of channels) {
            if (channel.lives.some((live) => live.run.held === undefined))
                return;
            if (!channel.source)
                continue;
            const native = ops.binding(channel.source, channel.property);
            first ??= native;
            if (!native?.native ||
                // Singular scale endpoints fail to interpolate on WebKit's scroll timeline.
                (native.property.startsWith('scale') &&
                    native.points.some((point) => point.value <= 0)) ||
                native.scroll !== first.scroll ||
                native.range[0] !== first.range[0] ||
                native.range[1] !== first.range[1])
                return;
            natives.set(channel.property, native);
        }
        return natives;
    };
    const timeline = (surface, group, depth, natives) => {
        const at = player.now();
        const first = [...natives.values()][0];
        const offsets = [
            ...new Set([...natives.values()].flatMap((n) => n.points.map((p) => p.time))),
        ].sort((a, b) => a - b);
        const frames = offsets.map((time) => {
            const value = (property) => {
                const native = natives.get(property);
                return composed(surface, property, at, native &&
                    (native.spatiallyReduced ? native.get() : sample(native.points, time)));
            };
            return {
                [group]: group === 'transform'
                    ? pose(surface, value, depth)
                    : String(cssValue(group, value(group))),
                offset: time / 1000,
            };
        });
        const animation = new view.Animation(new view.KeyframeEffect(surface.element, frames, {
            duration: 'auto',
            fill: 'both',
            easing: 'linear',
        }), new view.ScrollTimeline({ source: first.scroll.element, axis: first.scroll.axis }));
        try {
            if (!('rangeStart' in animation))
                throw new Error(process.env.NODE_ENV !== 'production' ? 'Animation ranges are unsupported.' : joltErrorCode("JLBOVMA"));
            Object.assign(animation, {
                rangeStart: `${first.range[0]}px`,
                rangeEnd: `${first.range[1]}px`,
            });
            void animation.finished.catch(() => { });
            animation.play();
        }
        catch {
            animation.cancel();
            return false;
        }
        surface.animations.set(group, animation);
        timelines.add(animation);
        return true;
    };
    const bound = (surface, group, depth, moving) => {
        for (const [channel, wire] of wires)
            if (channel.source !== wire.node)
                unwire(channel);
        const channels = [...surface.channels.values()];
        write(surface, group, css(surface, group, player.now(), depth));
        const natives = scrolling(channels);
        const native = !!natives?.size && timeline(surface, group, depth, natives);
        for (const channel of channels) {
            const wire = wires.get(channel);
            if (!wire || groupOf(channel.property) !== group || wire.listening === !native)
                continue;
            wire.cleanup?.();
            wire.listening = !native;
            const ending = () => end(surface, channel, wire.node);
            wire.cleanup = native
                ? wire.node.onDispose(ending)
                : wire.node.listen(() => schedule(surface, group), ending);
        }
        if (!native && moving)
            schedule(surface, group);
    };
    const forget = (target) => {
        for (const bound of [...all])
            if (bound.target === target) {
                all.delete(bound);
                for (const channel of bound.surface.channels.values())
                    unwire(channel);
                bound.changed?.();
            }
    };
    const clear = () => {
        for (const channel of [...wires.keys()])
            unwire(channel);
        all.clear();
        dirty.clear();
        share.scheduler.remove(task);
    };
    const reduced = core.runtime.onReducedMotion(() => {
        for (const bound of all)
            if (live(bound.surface))
                for (const group of new Set([...bound.channels.keys()].map(groupOf)))
                    render(bound.surface, group);
    });
    const cleanup = () => {
        clear();
        reduced();
    };
    core.cleanups.add(cleanup);
    core.releases.add(forget);
    (core.moves ??= new Set()).add((engine) => {
        if (core.scrollOps)
            engine.scrollOps ??= core.scrollOps;
        for (const bound of all) {
            const owned = [...bound.channels].filter(([property, [node]]) => bound.surface.channels.get(property)?.source === node);
            if (!owned.length || !bound.target.isConnected)
                continue;
            try {
                bound.delegate = onEngine(engine, bound.target, bindOnEngine(engine, bound.target, Object.fromEntries(owned.map(([property, [, handle]]) => [property, handle]))), new Set(owned.map(([, [node]]) => node)));
            }
            catch (error) {
                view.reportError(error);
            }
        }
        cleanup();
        core.cleanups.delete(cleanup);
        core.releases.delete(forget);
    });
    registry = { internals, all, wires, timelines, unwire };
    registries.set(core, registry);
    return registry;
}
function onCore(core, host, target, values) {
    const { player } = core;
    checkTarget(host, target);
    if (!values || typeof values !== 'object' || !Object.keys(values).length)
        throw new TypeError(process.env.NODE_ENV !== 'production' ? 'bind() requires numeric motion values.' : joltErrorCode("J1GQ7PQ"));
    const { nodes } = shareOf(core, host);
    const channels = new Map();
    for (const [name, value] of Object.entries(values)) {
        if (/^shadow|Radius[XY]$/.test(name))
            needsEngine(`Binding "${name}"`);
        if (!supported.test(name) && !shorthands[name])
            throw new TypeError(process.env.NODE_ENV !== 'production' ? 'Unsupported binding property.' : joltErrorCode("JIEF8H8"));
        const source = nodes.get(value);
        if (!source || source.disposed)
            throw new TypeError(process.env.NODE_ENV !== 'production' ? 'Bindings require a live value from this runtime.' : joltErrorCode("JEEBHJ4"));
        for (const property of expand(name)) {
            if (name !== property && values[property])
                continue;
            if (/olor/.test(property) !== (source.kind === 'color'))
                throw new TypeError(process.env.NODE_ENV !== 'production' ? 'Color channels require a color mapping; numeric channels require numeric values.' : joltErrorCode("JICGMIV"));
            channels.set(property, [source, value]);
        }
    }
    const registry = registryOf(core, host);
    const [surfaceOf, channelOf, , , , , render, halt] = registry.internals;
    const surface = surfaceOf(target);
    const bound = { target, surface, channels };
    const held = [];
    for (const [property, [node]] of channels) {
        const channel = channelOf(surface, property);
        registry.unwire(channel);
        channel.source = node;
        registry.wires.set(channel, { node });
        held.push(...channel.lives);
    }
    registry.all.add(bound);
    const groups = new Set([...channels.keys()].map(groupOf));
    if (held.length)
        halt(held);
    for (const group of groups)
        render(surface, group);
    const holds = ([property, [node]]) => surface.channels.get(property)?.source === node;
    const live = () => player.surfaces.get(target) === surface;
    return {
        owns: () => bound.delegate ? bound.delegate.owns() : live() && [...channels].every(holds),
        some: () => bound.delegate ? bound.delegate.some() : live() && [...channels].some(holds),
        path: () => bound.delegate
            ? bound.delegate.path()
            : [...groups].some((group) => registry.timelines.has(surface.animations.get(group)))
                ? 'scroll-timeline'
                : 'scheduler',
        watch(changed) {
            bound.changed = changed;
        },
        rebuild() {
            if (bound.delegate)
                bound.delegate.rebuild();
            else if (player.surfaces.get(target) === surface)
                for (const group of groups)
                    render(surface, group);
        },
        dispose() {
            if (bound.delegate)
                return bound.delegate.dispose();
            registry.all.delete(bound);
            if (player.surfaces.get(target) !== surface)
                return;
            if (!target.isConnected)
                return core.runtime.release(target);
            for (const [property, [node]] of channels) {
                const channel = surface.channels.get(property);
                if (channel.source !== node)
                    continue;
                channel.rest = node.get();
                channel.source = undefined;
                registry.unwire(channel);
                render(surface, groupOf(property));
            }
        },
    };
}
/** Bind values to an element's base channels, on the core or on the engine. */
export function bindValues(host, target, values) {
    const engine = host.engine;
    return engine
        ? onEngine(engine, target, bindOnEngine(engine, target, values), new Set(Object.values(values).map((value) => engine.nodes.get(value))))
        : onCore(host.core, host, target, values);
}
import { errorCode as joltErrorCode } from '../core/error-code.js'
//# sourceMappingURL=bindings.js.map