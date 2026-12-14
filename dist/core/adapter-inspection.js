const definitions = new WeakMap();
const hooks = new WeakMap();
export function registerAdapterInspection(property, definition) {
    definitions.set(property, definition);
}
export function adapterEvent(property, kind, owner, previous) {
    const listeners = hooks.get(property);
    if (listeners)
        for (const listener of listeners)
            listener.event(kind, owner, previous);
    if (kind === 'dispose') {
        definitions.delete(property);
        hooks.delete(property);
    }
}
/** Disabled path performs one WeakMap lookup and allocates no timing/sample objects. */
export function adapterMeasure(property, kind) {
    const listeners = hooks.get(property);
    if (!listeners?.size)
        return undefined;
    const starts = [...listeners].map((listener) => [listener, listener.now()]);
    return (components = 0) => {
        for (const [listener, start] of starts)
            listener.event(kind, undefined, undefined, Math.max(0, listener.now() - start), components);
    };
}
/** Explicit, bounded, pull-only registration. Weak references do not keep targets alive. */
export function createAdapterInspector(options) {
    if (options.development !== true)
        throw new TypeError(process.env.NODE_ENV !== 'production' ? 'Adapter inspection requires development: true.' : joltErrorCode("J1XBB6P"));
    const capacity = options.capacity ?? 240;
    if (!Number.isInteger(capacity) || capacity < 8 || capacity > 2000)
        throw new RangeError(process.env.NODE_ENV !== 'production' ? 'Inspector capacity is 8–2000.' : joltErrorCode("JSZVPA9"));
    const properties = new Map();
    const activities = new Map();
    const identities = new WeakMap(), labels = new WeakMap();
    let sequence = 0, next = 0, disposed = false;
    const events = [];
    const cost = {
        reads: 0,
        readMs: 0,
        prepareMs: 0,
        updateMs: 0,
        writes: 0,
        preparedComponents: 0,
        droppedEvents: 0,
    };
    const identity = (value) => {
        let id = identities.get(value);
        if (!id) {
            id = ++next;
            identities.set(value, id);
        }
        return id;
    };
    const validID = (id) => {
        if (disposed)
            throw new Error(process.env.NODE_ENV !== 'production' ? 'Adapter inspector is disposed.' : joltErrorCode("JMR4HB8"));
        if (!/^[A-Za-z][\w.-]{0,63}$/.test(id) || properties.has(id) || activities.has(id))
            throw new TypeError(process.env.NODE_ENV !== 'production' ? 'Use a unique non-personal ASCII inspector ID.' : joltErrorCode("J2VOQSF"));
        if (properties.size + activities.size >= 128)
            throw new RangeError(process.env.NODE_ENV !== 'production' ? 'Inspect at most 128 explicit resources.' : joltErrorCode("JVUSXIZ"));
    };
    const remove = (id) => {
        properties.get(id)?.off();
        properties.delete(id);
    };
    return {
        watch(property, id) {
            validID(id);
            const definition = definitions.get(property);
            if (!definition)
                throw new TypeError(process.env.NODE_ENV !== 'production' ? 'This resource does not expose adapter inspection.' : joltErrorCode("JPGMFEC"));
            const ref = new WeakRef(property);
            const listener = {
                now: options.now,
                event(kind, owner, previous, jsMs, components) {
                    if (disposed || !properties.has(id))
                        return;
                    events.push({
                        sequence: ++sequence,
                        at: options.now(),
                        target: id,
                        kind,
                        ...(owner && { owner: identity(owner), ownerLabel: labels.get(owner) }),
                        ...(previous && {
                            previous: identity(previous),
                            previousLabel: labels.get(previous),
                        }),
                        ...(jsMs !== undefined && { jsMs }),
                        ...(components !== undefined && { preparedComponents: components }),
                    });
                    if (events.length > capacity) {
                        events.shift();
                        cost.droppedEvents++;
                    }
                    if (kind === 'prepare') {
                        cost.prepareMs += jsMs ?? 0;
                        cost.preparedComponents += components ?? 0;
                    }
                    if (kind === 'write') {
                        cost.updateMs += jsMs ?? 0;
                        cost.writes++;
                    }
                    if (kind === 'dispose')
                        remove(id);
                },
            };
            let listeners = hooks.get(property);
            if (!listeners) {
                listeners = new Set();
                hooks.set(property, listeners);
            }
            listeners.add(listener);
            const held = listeners;
            properties.set(id, { ref, off: () => held.delete(listener) });
            return () => remove(id);
        },
        activity(activity, id) {
            validID(id);
            activities.set(id, new WeakRef(activity));
            return () => {
                activities.delete(id);
            };
        },
        label(owner, label) {
            if (typeof label !== 'string' || !label || label.length > 100)
                throw new TypeError(process.env.NODE_ENV !== 'production' ? 'Use a short non-personal inspector label.' : joltErrorCode("JDBGJPG"));
            labels.set(owner, label);
            const id = identities.get(owner);
            if (id)
                for (const event of events) {
                    if (event.owner === id)
                        event.ownerLabel = label;
                    if (event.previous === id)
                        event.previousLabel = label;
                }
        },
        read() {
            const start = options.now();
            const result = [];
            for (const [id, entry] of properties) {
                const property = entry.ref.deref(), definition = property && definitions.get(property);
                if (!definition) {
                    remove(id);
                    continue;
                }
                let observation;
                try {
                    observation = definition.read();
                }
                catch {
                    remove(id);
                    continue;
                }
                if (!observation.alive) {
                    remove(id);
                    continue;
                }
                result.push({
                    id,
                    name: definition.name,
                    units: [...definition.units],
                    platform: definition.platform,
                    target: identity(definition.target),
                    values: observation.values ? [...observation.values] : null,
                    observation: observation.values ? 'adapter-read' : 'unavailable',
                    binding: observation.binding,
                    paused: observation.paused,
                    ...(observation.owner && {
                        owner: identity(observation.owner),
                        ownerLabel: labels.get(observation.owner),
                    }),
                });
            }
            const demand = [];
            for (const [id, ref] of activities) {
                const activity = ref.deref();
                if (!activity || activity.disposed) {
                    activities.delete(id);
                    continue;
                }
                demand.push({
                    id,
                    active: activity.active,
                    suspended: activity.suspended,
                    references: activity.size,
                });
            }
            cost.reads++;
            cost.readMs += Math.max(0, options.now() - start);
            return {
                version: 1,
                properties: result,
                activities: demand,
                events: events.map((e) => ({ ...e })),
                cost: { ...cost },
                unavailable: ['gpuTime', 'nativeSamplingTime', 'allocatedBytes'],
            };
        },
        clear() {
            events.length = 0;
        },
        dispose() {
            if (disposed)
                return;
            disposed = true;
            for (const id of properties.keys())
                remove(id);
            activities.clear();
            events.length = 0;
        },
    };
}
import { errorCode as joltErrorCode } from './error-code.js'
//# sourceMappingURL=adapter-inspection.js.map