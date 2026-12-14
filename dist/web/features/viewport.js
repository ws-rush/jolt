import { prepareArrival, delayPlans } from '../arrival.js';
import { createViewportEntrance, } from '../viewport.js';
export function viewportEnter(runtime, target, options = {}) {
    runtime.assert();
    if (!options || typeof options !== 'object')
        throw new TypeError(process.env.NODE_ENV !== 'production' ? 'Expected viewport options.' : joltErrorCode("JS98WCZ"));
    const targets = runtime.targets(target);
    const frames = options.keyframes ?? 'fadeInUp';
    const { plans, stagger } = prepareArrival(frames, options.transition, runtime.presets);
    let controller;
    controller = createViewportEntrance(targets, options, {
        document: runtime.document,
        alive: () => !runtime.disposed,
        reduced: () => runtime.reduced(),
        preference: runtime.watchPreference,
        stagger,
        play: (index, delay) => runtime.play(targets[index], frames, undefined, undefined, [
            delayPlans(plans, delay),
        ]),
        forget: () => {
            if (controller)
                runtime.viewportEntrances.delete(controller);
        },
    });
    runtime.viewportEntrances.add(controller);
    return controller;
}
import { errorCode as joltErrorCode } from '../../core/error-code.js'
//# sourceMappingURL=viewport.js.map