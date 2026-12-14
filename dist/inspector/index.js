import { createAdapterInspector, } from '../core/adapter-inspection.js';
import { Application, isIOS } from '@nativescript/core';
import { getDriver, setDriver } from '../driver/index.js';
import { inspectViewMotion } from '../engine.js';
import { inspectViewBindings } from '../motion-value.js';
import { isProperty, readValue } from '../properties.js';
import { inspectorCostTime, probeProperties, startProbe, } from './probe.js';
export { inspectorSpring, springCode } from './tuning.js';
export { inspectorPlot } from './plot.js';
let installed = false;
/** Import only inside a development entry. One inspector may own the optional hooks. */
export function createMotionInspector(options) {
    if (options.development !== true)
        throw new Error(process.env.NODE_ENV !== 'production' ? 'The motion inspector requires development: true.' : joltErrorCode("JWPAZNK"));
    if (installed)
        throw new Error(process.env.NODE_ENV !== 'production' ? 'Dispose the existing motion inspector first.' : joltErrorCode("J7RYVJ7"));
    const capacity = options.capacity ?? 240, hertz = options.hertz ?? 60;
    if (!Number.isInteger(capacity) ||
        capacity < 8 ||
        capacity > 600 ||
        !Number.isFinite(hertz) ||
        hertz < 1 ||
        hertz > 120)
        throw new RangeError(process.env.NODE_ENV !== 'production' ? 'Inspector capacity is 8–600 and hertz is 1–120.' : joltErrorCode("JBXEBVM"));
    const base = getDriver();
    const adapters = createAdapterInspector({
        development: true,
        capacity,
        now: inspectorCostTime,
    });
    const views = new Map(), releases = new Map();
    const identities = new WeakMap(), labels = new WeakMap();
    const handles = new Map();
    const names = new Map();
    const histories = new Map();
    const events = [], samples = [];
    let nextId = 0, selected = null, property = 'x';
    let probe, disposed = false, status = 'No view selected';
    const overhead = {
        reads: 0,
        jsReadMs: 0,
        hookMs: 0,
        nativeSamples: 0,
        nativeSampleMs: 0,
        nativeDrainMs: 0,
        dropped: 0,
    };
    const identity = (value) => {
        let id = identities.get(value);
        if (!id)
            identities.set(value, (id = `owner-${++nextId}`));
        return id;
    };
    const boundedPush = (array, item) => {
        array.push(item);
        if (array.length > capacity)
            array.shift();
    };
    const isSelected = (view) => !!selected && views.get(selected) === view;
    const pruneAdopted = () => {
        // Handles captured after play() started do not have our completion callback.
        for (const [handle, run] of handles)
            if (run.adopted && !inspectViewMotion(run.view).some((e) => e.handle === handle))
                handles.delete(handle);
    };
    const position = (run, at) => run.track.valueAt(run.elapsed + (run.paused ? 0 : at - run.anchor));
    const segment = (run, at) => {
        if (!isSelected(run.view))
            return;
        let history = histories.get(run.track.property);
        if (!history)
            histories.set(run.track.property, (history = []));
        const frozen = { ...run };
        boundedPush(history, {
            at,
            owner: run.owner,
            position: (time) => position(frozen, time),
        });
    };
    const note = (run, kind, previous) => {
        if (isSelected(run.view))
            boundedPush(events, {
                at: base.now(),
                property: run.track.property,
                owner: run.owner,
                kind,
                previous,
            });
    };
    const wrapper = Object.create(base);
    wrapper.play = (view, track, startedAt, onEnd) => {
        if (!isSelected(view))
            return base.play(view, track, startedAt, onEnd);
        const begin = base.now();
        const cost = inspectorCostTime();
        const entries = inspectViewMotion(view).filter((entry) => entry.property === track.property);
        const entry = entries.find((e) => e.track === track);
        const previous = histories.get(track.property)?.at(-1)?.owner;
        const run = {
            view,
            track,
            owner: identity(entry?.owner ?? track),
            anchor: startedAt,
            elapsed: 0,
            paused: false,
            stopped: false,
        };
        let completed = false, handle;
        const finished = (ok) => {
            completed = true;
            if (!disposed && !run.stopped && isSelected(view)) {
                note(run, ok === false ? 'stop' : 'complete');
                const at = base.now(), value = ok === false ? position(run, at) : track.to;
                let history = histories.get(track.property);
                if (!history)
                    histories.set(track.property, (history = []));
                boundedPush(history, { at, owner: run.owner, position: () => value });
            }
            handles.delete(handle);
            onEnd(ok);
        };
        const nativeBegin = inspectorCostTime();
        handle = base.play(view, track, startedAt, finished);
        const nativeCost = inspectorCostTime() - nativeBegin;
        if (!completed) {
            run.elapsed = base.elapsed?.(handle) ?? base.now() - startedAt;
            run.anchor = base.now();
            handles.set(handle, run);
            segment(run, begin);
            note(run, previous && previous !== 'model' && previous !== run.owner ? 'replace' : 'start', previous);
        }
        overhead.hookMs += inspectorCostTime() - cost - nativeCost;
        return handle;
    };
    wrapper.stop = (view, handle) => {
        const cost = inspectorCostTime();
        const run = handles.get(handle);
        if (run) {
            const at = base.now();
            run.elapsed += run.paused ? 0 : at - run.anchor;
            run.anchor = at;
            run.paused = true;
            run.stopped = true;
            segment(run, at);
            note(run, 'stop');
            handles.delete(handle);
        }
        overhead.hookMs += inspectorCostTime() - cost;
        base.stop(view, handle);
    };
    if (base.control)
        wrapper.control = (view, handle, elapsed, paused, command) => {
            base.control(view, handle, elapsed, paused, command);
            const cost = inspectorCostTime();
            const run = handles.get(handle);
            if (run) {
                run.elapsed = base.elapsed?.(handle) ?? elapsed;
                run.anchor = base.now();
                run.paused = paused;
                segment(run, run.anchor);
                note(run, command ?? 'seek');
            }
            overhead.hookMs += inspectorCostTime() - cost;
        };
    // Native implementations use closures, but bind inherited methods for custom drivers too.
    for (const key of [
        'now',
        'frame',
        'clock',
        'sync',
        'elapsed',
        'presented',
        'after',
        'layoutFrame',
        'afterLayout',
        'reducedMotion',
        'watchReducedMotion',
    ]) {
        const fn = base[key];
        if (fn)
            Object.defineProperty(wrapper, key, { value: fn.bind(base), configurable: true });
    }
    const halt = () => {
        probe?.dispose();
        probe = undefined;
    };
    const suspend = () => {
        halt();
        status = 'Sampling stopped in background; select a view to resume';
    };
    const assertOpen = () => {
        if (disposed)
            throw new Error(process.env.NODE_ENV !== 'production' ? 'Motion inspector is disposed.' : joltErrorCode("JUY8D8X"));
    };
    const graph = (node) => ({
        id: identity(node.identity),
        label: labels.get(node.identity) ?? node.kind,
        kind: node.kind,
        value: node.value,
        mappings: node.mappings.map((m) => ({
            input: [...m.input],
            output: [...m.output],
            clamp: m.clamp,
        })),
        input: node.input ? graph(node.input) : undefined,
    });
    const result = {
        adapters,
        watch(view, id) {
            assertOpen();
            if (!id || id.length > 100 || views.has(id) || views.size >= 32)
                throw new Error(process.env.NODE_ENV !== 'production' ? 'Watch up to 32 views using unique, nonempty IDs of at most 100 characters.' : joltErrorCode("J33UW02"));
            views.set(id, view);
            const unloaded = () => {
                if (selected === id) {
                    halt();
                    status = 'Selected view unloaded';
                }
            };
            view.on('unloaded', unloaded);
            const release = () => {
                if (views.get(id) !== view)
                    return;
                if (selected === id) {
                    halt();
                    selected = null;
                    histories.clear();
                    samples.length = 0;
                    events.length = 0;
                }
                view.off('unloaded', unloaded);
                views.delete(id);
                releases.delete(id);
                for (const [handle, run] of handles)
                    if (run.view === view)
                        handles.delete(handle);
            };
            releases.set(id, release);
            return release;
        },
        select(id, nextProperty = 'x') {
            assertOpen();
            pruneAdopted();
            const view = views.get(id);
            if (!view)
                throw new Error(process.env.NODE_ENV !== 'production' ? `Unknown inspector view: ${id}` : joltErrorCode("J7NXABN"));
            if (!isProperty(nextProperty))
                throw new Error(process.env.NODE_ENV !== 'production' ? 'Unknown inspector property.' : joltErrorCode("J4WLJUH"));
            halt();
            selected = id;
            property = nextProperty;
            histories.clear();
            samples.length = 0;
            events.length = 0;
            // Existing animations are inspected without replaying or stealing ownership.
            const existing = inspectViewMotion(view);
            for (const entry of existing) {
                if (entry.layer !== undefined ||
                    existing.some((e) => e.property === entry.property && e.layer !== undefined))
                    continue;
                const run = {
                    view,
                    track: entry.track,
                    owner: identity(entry.owner),
                    elapsed: entry.elapsed,
                    anchor: base.now(),
                    paused: entry.paused,
                    stopped: false,
                    adopted: true,
                };
                segment(run, run.anchor);
                if (!handles.has(entry.handle))
                    handles.set(entry.handle, run);
            }
            for (const run of handles.values())
                if (run.view === view)
                    segment(run, base.now());
            if (!histories.has(property) &&
                !existing.some((e) => e.property === property) &&
                !inspectViewBindings(view).some((b) => b.property === property)) {
                try {
                    const value = readValue(view, property);
                    histories.set(property, [
                        { at: base.now(), owner: 'model', position: () => value },
                    ]);
                }
                catch {
                    /* A view may not expose this optional decoration. */
                }
            }
            try {
                if (!probeProperties.includes(property)) {
                    status = `Native sampling unavailable for ${property}`;
                    return;
                }
                probe = startProbe(view, capacity, hertz);
                status = 'Sampling native values';
            }
            catch (error) {
                status = `Native sampling unavailable: ${String(error)}`;
            }
        },
        label(animation, label) {
            assertOpen();
            if (!label || label.length > 100)
                throw new Error(process.env.NODE_ENV !== 'production' ? 'Use a short nonempty label.' : joltErrorCode("J2D7YA5"));
            adapters.label(animation, label);
            labels.set(animation, label);
            names.set(identity(animation), label);
            if (names.size > capacity)
                names.delete(names.keys().next().value);
        },
        read() {
            assertOpen();
            pruneAdopted();
            const begin = inspectorCostTime(), view = selected ? views.get(selected) : undefined;
            if (probe) {
                const batch = probe.drain();
                const index = probeProperties.indexOf(property) + 1;
                const history = histories.get(property) ?? [];
                for (const row of batch.rows) {
                    const at = row[0];
                    if (at === null)
                        continue;
                    const source = [...history].reverse().find((s) => s.at <= at);
                    const expected = source?.position(at);
                    const observed = index > 0 ? (row[index] ?? null) : null;
                    boundedPush(samples, {
                        at,
                        expected: expected !== undefined && Number.isFinite(expected) ? expected : null,
                        observed,
                        source: observed === null
                            ? 'unavailable'
                            : isIOS
                                ? 'presentation-layer'
                                : 'native-view',
                    });
                }
                Object.assign(overhead, {
                    nativeSamples: batch.samples,
                    nativeSampleMs: batch.sampleCpuMs,
                    nativeDrainMs: batch.drainCpuMs,
                    dropped: batch.dropped,
                });
                if (!batch.active) {
                    halt();
                    status = 'Native sampling stopped; select a view to resume';
                }
            }
            const properties = view
                ? inspectViewMotion(view).map((e) => ({
                    property: e.property,
                    layer: e.layer,
                    owner: identity(e.owner),
                    label: labels.get(e.owner) ?? identity(e.owner),
                    target: e.track.to,
                    value: e.track.valueAt(e.elapsed),
                    velocity: e.paused ? 0 : e.track.velocityAt(e.elapsed),
                    elapsed: e.elapsed,
                    delay: e.track.delay,
                    duration: e.track.end,
                    paused: e.paused,
                }))
                : [];
            const bindings = view
                ? inspectViewBindings(view).map((b) => ({
                    property: b.property,
                    value: b.value,
                    source: graph(b.source),
                }))
                : [];
            overhead.reads++;
            overhead.jsReadMs += inspectorCostTime() - begin;
            return {
                adapters: adapters.read(),
                selected,
                property,
                properties,
                bindings,
                events: events.map((e) => ({
                    ...e,
                    label: names.get(e.owner),
                    previousLabel: e.previous ? names.get(e.previous) : undefined,
                })),
                samples: samples.map((s) => ({ ...s })),
                status,
                overhead: { ...overhead },
            };
        },
        control(animation, command, progress) {
            assertOpen();
            if (command === 'seek') {
                if (progress === undefined ||
                    !Number.isFinite(progress) ||
                    progress < 0 ||
                    progress > 1 ||
                    !Number.isFinite(animation.duration))
                    throw new RangeError(process.env.NODE_ENV !== 'production' ? 'Scrubbing requires a finite animation and progress from 0 to 1.' : joltErrorCode("JHKME92"));
                animation.pause();
                animation.progress = progress;
            }
            else
                animation[command]();
        },
        dispose() {
            adapters.dispose();
            if (disposed)
                return;
            disposed = true;
            halt();
            for (const release of [...releases.values()])
                release();
            handles.clear();
            names.clear();
            histories.clear();
            events.length = 0;
            samples.length = 0;
            Application.off(Application.suspendEvent, suspend);
            if (getDriver() === wrapper)
                setDriver(base);
            installed = false;
        },
    };
    setDriver(wrapper);
    installed = true;
    Application.on(Application.suspendEvent, suspend);
    return result;
}
import { errorCode as joltErrorCode } from '../core/error-code.js'
//# sourceMappingURL=index.js.map