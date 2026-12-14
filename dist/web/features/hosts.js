import { identity } from '../types.js';
export function interactionHost(runtime) {
    return {
        animate: runtime.animate.bind(runtime),
        geometry: runtime.geometryLease.bind(runtime),
        layer: (name) => `jolt:interaction:${name}:${++runtime.nextInteraction}`,
        set: runtime.set.bind(runtime),
        stop: runtime.stop.bind(runtime),
        refresh: runtime.refresh.bind(runtime),
        scope: runtime.scope.bind(runtime),
        scheduler: runtime.scheduler,
        error: runtime.report,
        after: (ms, action) => runtime.timers.after(ms, action),
        reduced: () => runtime.reduced(),
        onReduced: (callback) => {
            runtime.preferenceListeners.add(callback);
            return () => runtime.preferenceListeners.delete(callback);
        },
        register: (target, resource, refresh) => {
            const entries = runtime.interactions.get(target) ?? new Map();
            entries.set(resource, refresh);
            runtime.interactions.set(target, entries);
            runtime.observe();
            return () => {
                entries.delete(resource);
                if (!entries.size)
                    runtime.interactions.delete(target);
                runtime.observe();
            };
        },
    };
}
export function effectHost(runtime) {
    return {
        ...interactionHost(runtime),
        identity: runtime,
        document: runtime.document,
        settings: () => ({
            timeScale: runtime.settings.timeScale,
            reducedMotion: runtime.reduced(),
        }),
        maxKeyframes: runtime.maxKeyframes,
        remember: (animation) => runtime.rememberPlayback(animation),
        value: (source, color) => {
            const node = runtime.nodes.get(source);
            if (!node || node.disposed || node.kind !== (color ? 'color' : 'number'))
                throw new TypeError(process.env.NODE_ENV !== 'production' ? 'Gradient bindings need live values of the correct kind from this runtime.' : joltErrorCode("JDLDKRT"));
            return node;
        },
        visibility: (callback) => {
            runtime.groupVisibility.add(callback);
            return () => runtime.groupVisibility.delete(callback);
        },
    };
}
export function platformHost(runtime) {
    return {
        ...interactionHost(runtime),
        ...effectHost(runtime),
    };
}
import { errorCode as joltErrorCode } from '../../core/error-code.js'
//# sourceMappingURL=hosts.js.map