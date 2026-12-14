import { DiagnosticCollector, } from '../diagnostics.js';
export function diagnostics(runtime, options) {
    runtime.assert();
    if (runtime.diagnostic)
        throw new Error(process.env.NODE_ENV !== 'production' ? 'This runtime already has a diagnostics owner.' : joltErrorCode("JJZBFOT"));
    const collector = new DiagnosticCollector(options, () => diagnosticSnapshot(runtime, collector), () => {
        if (runtime.diagnostic === collector)
            runtime.diagnostic = undefined;
    });
    runtime.diagnostic = collector;
    return collector.handle();
}
export function diagnosticSnapshot(runtime, collector) {
    return {
        disposed: runtime.disposed,
        resources: {
            surfaces: runtime.surfaces.size,
            animations: runtime.animations.size,
            values: runtime.values.size,
            paths: runtime.paths.size,
            itemAnimations: runtime.itemAnimations.size,
            stateControllers: runtime.stateControllers.size,
            groups: runtime.groups.size,
            timers: runtime.timers.size,
            scopes: runtime.scopes.size,
            pointerFollowers: runtime.pointerFollowers.size,
            propertyResources: runtime.propertyResources.size,
            renderActivities: runtime.renderActivities.size,
            viewportEntrances: runtime.viewportEntrances.size,
            presses: runtime.presses.size,
            drags: runtime.drags.size,
            interactions: [...runtime.interactions.values()].reduce((sum, entries) => sum + entries.size, 0),
            sizes: runtime.sizes.size,
            layouts: runtime.layouts.size,
            sharedLayouts: runtime.sharedLayouts.size,
            scrollSources: runtime.scrollSources.size,
            observers: runtime.observers.size,
            geometryObservers: [...runtime.surfaces.values()].reduce((sum, surface) => sum + surface.geometryObservers, 0),
            frameTasks: runtime.scheduler.size,
            framePending: runtime.scheduler.pending,
            preferenceListeners: runtime.preferenceListeners.size,
        },
        targets: [...runtime.surfaces.values()].map((surface) => ({
            id: collector.id(surface.target),
            execution: surface.path,
            channels: [
                ...[...surface.state.entries.values()].map((entry) => ({
                    property: entry.property,
                    layer: entry.layer,
                    kind: 'animation',
                    owner: collector.id(entry.owner),
                    paused: entry.owner.paused,
                })),
                ...[...surface.state.bindings.values()].map((entry) => ({
                    property: entry.property,
                    kind: 'value',
                    owner: collector.id(entry.source),
                })),
                ...[...surface.state.rest].map(([key, rest]) => ({
                    property: rest.property,
                    layer: JSON.parse(key)[1] ?? undefined,
                    kind: 'rest',
                })),
            ],
        })),
    };
}
import { errorCode as joltErrorCode } from '../../core/error-code.js'
//# sourceMappingURL=diagnostics.js.map