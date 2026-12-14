import { createMotionStates, } from '../motion-states.js';
import { prepare } from '../plan.js';
import { cssName } from '../properties.js';
export function motionStates(runtime, targets, definitions, options = {}) {
    runtime.assert();
    let controller;
    const result = createMotionStates(targets, definitions, options, {
        assert: () => runtime.assert(),
        validateTarget: (target) => {
            runtime.targets(target);
        },
        prepare: (target, frames, transition) => {
            const plans = prepare(frames, transition, runtime.presets, 1);
            if (target)
                runtime.compileElements([target], plans, runtime.now());
            else
                for (const plan of plans[0])
                    for (const value of plan.frames) {
                        if (value === null || typeof value === 'number')
                            continue;
                        const property = plan.source.endsWith('RadiusX') || plan.source.endsWith('RadiusY')
                            ? plan.source.slice(0, -1)
                            : plan.source;
                        if (!runtime.view.CSS.supports(property === 'shadowColor' ? 'color' : cssName(property), value))
                            throw new TypeError(process.env.NODE_ENV !== 'production' ? `Invalid ${property}: ${value}` : joltErrorCode("JGG6X22"));
                    }
            return () => {
                if (!target)
                    throw new Error(process.env.NODE_ENV !== 'production' ? 'Attach a target before playing.' : joltErrorCode("JWO0FG5"));
                return runtime.play(target, {}, undefined, undefined, plans);
            };
        },
        set: (target, frames) => {
            runtime.set(target, frames);
        },
        forget: () => {
            if (controller)
                runtime.stateControllers.delete(controller);
        },
    });
    controller = result;
    runtime.stateControllers.add(result);
    return result;
}
import { errorCode as joltErrorCode } from '../../core/error-code.js'
//# sourceMappingURL=states.js.map