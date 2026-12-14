import { validateSize, SizeOperation, } from '../size.js';
export function animateSize(runtime, target, values, changeOrOptions, options) {
    runtime.assert();
    runtime.targets(target);
    const change = typeof changeOrOptions === 'function' ? changeOrOptions : undefined;
    const config = change
        ? options
        : changeOrOptions;
    validateSize(values, change, config);
    let operation;
    operation = new SizeOperation(target, { ...values }, change, config, {
        scheduler: runtime.scheduler,
        settings: () => ({
            timeScale: runtime.settings.timeScale,
            reducedMotion: runtime.reduced(),
        }),
        geometry: (target) => runtime.geometryLease(target),
        forget: () => {
            if (runtime.sizes.get(target) === operation)
                runtime.sizes.delete(target);
        },
    }, runtime.sizes.get(target));
    runtime.sizes.set(target, operation);
    return operation;
}
//# sourceMappingURL=size.js.map