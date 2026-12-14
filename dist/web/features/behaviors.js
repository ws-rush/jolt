import { createMotionBehaviors, } from '../../core/motion-behaviors.js';
export function motionBehaviors(runtime, definitions, options = {}) {
    runtime.assert();
    const controller = createMotionBehaviors(definitions, options, {
        scope: () => runtime.scope(),
        hidden: () => runtime.document.hidden,
        visibility: (callback) => {
            runtime.groupVisibility.add(callback);
            return () => runtime.groupVisibility.delete(callback);
        },
        disposed: () => runtime.behaviorControllers.delete(controller),
    });
    runtime.behaviorControllers.add(controller);
    return controller;
}
//# sourceMappingURL=behaviors.js.map