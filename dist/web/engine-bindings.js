import { keyframeProperties, expand, isColor, isTransform, } from './properties.js';
import { keyOf } from './types.js';
const clone = (state) => ({
    bindings: new Map(state.bindings),
    entries: new Map(state.entries),
    rest: new Map(state.rest),
});
/**
 * Bind values on the engine, to base channels or to a private layer's transform
 * and opacity. Only bundles with values carry it.
 */
export function bindOnEngine(runtime, target, values, layer) {
    runtime.assert();
    runtime.targets(target);
    if (!values || typeof values !== 'object' || !Object.keys(values).length)
        throw new TypeError(process.env.NODE_ENV !== 'production' ? 'bind() requires numeric motion values.' : joltErrorCode("J1GQ7PQ"));
    runtime.unbinding ??= unbindOnEngine;
    const surface = runtime.surfaceOf(target);
    const state = clone(surface.state);
    const added = new Map();
    for (const [name, value] of Object.entries(values)) {
        if (!keyframeProperties.includes(name))
            throw new TypeError(process.env.NODE_ENV !== 'production' ? 'Unsupported binding property.' : joltErrorCode("JIEF8H8"));
        const source = runtime.nodes.get(value);
        if (!source || source.disposed)
            throw new TypeError(process.env.NODE_ENV !== 'production' ? 'Bindings require a live value from this runtime.' : joltErrorCode("JEEBHJ4"));
        for (const property of expand(name)) {
            if (name !== property && values[property])
                continue;
            if (name === 'borderRadius' && values[property.slice(0, -1)])
                continue;
            if (isColor(property) !== (source.kind === 'color'))
                throw new TypeError(process.env.NODE_ENV !== 'production' ? 'Color channels require a color mapping; numeric channels require numeric values.' : joltErrorCode("JICGMIV"));
            runtime.ensureRadius(state, surface, property);
            if (layer && !isTransform(property))
                throw new TypeError(process.env.NODE_ENV !== 'production' ? 'Interaction layers require transform or opacity channels.' : joltErrorCode("J5LPBWY"));
            const key = keyOf(property, layer), entry = { property, source, layer };
            state.entries.delete(key);
            state.rest.delete(key);
            state.bindings.set(key, entry);
            added.set(key, entry);
        }
    }
    runtime.transaction(new Map([[surface, state]]), runtime.now());
    // Interaction consumers explicitly track changing image, row and header geometry.
    // Keep that lease active until their private contribution has been removed.
    const geometry = layer ? surface.observeGeometry() : undefined;
    return {
        dispose: () => {
            try {
                unbindOnEngine(runtime, surface, added);
            }
            finally {
                geometry?.dispose();
            }
        },
        owns: () => !surface.disposed &&
            [...added].every(([key, entry]) => surface.state.bindings.get(key) === entry),
        timeline: () => !surface.disposed && surface.path === 'scroll-timeline',
    };
}
/** Measure a surface again and prepare its playback from the current state. */
export function rebuildOnEngine(runtime, target) {
    const surface = runtime.surfaces.get(target);
    if (!surface)
        return;
    surface.refreshGeometry();
    runtime.transaction(new Map([[surface, clone(surface.state)]]), runtime.now());
}
function unbindOnEngine(runtime, surface, selected) {
    if (surface.disposed)
        return;
    if (runtime.unavailable(surface.target)) {
        runtime.release(surface.target);
        return;
    }
    const state = clone(surface.state);
    for (const [key, entry] of selected)
        if (state.bindings.get(key) === entry) {
            state.bindings.delete(key);
            if (entry.layer)
                state.rest.delete(key);
            else
                runtime.rest(state, key, entry.property, entry.source.get());
        }
    if (state.bindings.size !== surface.state.bindings.size) {
        try {
            runtime.transaction(new Map([[surface, state]]), runtime.now());
        }
        catch (error) {
            runtime.release(surface.target);
            throw error;
        }
    }
}
import { errorCode as joltErrorCode } from '../core/error-code.js'
//# sourceMappingURL=engine-bindings.js.map