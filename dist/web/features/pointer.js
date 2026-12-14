import { createPointerFollow, } from '../pointer.js';
export function pointerFollow(runtime, region, options = {}) {
    runtime.assert();
    runtime.targets(region);
    let controller;
    controller = createPointerFollow(region, options, {
        runtime: runtime,
        scheduler: runtime.scheduler,
        reduced: () => runtime.reduced(),
        preference: runtime.watchPreference,
        forget: () => {
            if (controller)
                runtime.pointerFollowers.delete(controller);
        },
    });
    runtime.pointerFollowers.add(controller);
    return controller;
}
//# sourceMappingURL=pointer.js.map