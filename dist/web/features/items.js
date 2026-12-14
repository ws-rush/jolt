import { createItemsAnimation, } from '../items.js';
import { prepare } from '../plan.js';
export function animateItems(runtime, items, animation = 'fadeInUp', options = {}) {
    runtime.assert();
    let controller;
    controller = createItemsAnimation(items, animation, options, {
        document: runtime.document,
        assert: () => runtime.assert(),
        alive: () => !runtime.disposed,
        reduced: () => runtime.reduced(),
        preference: runtime.watchPreference,
        prepare: (input, frames, transition) => {
            const targets = runtime.targets(input);
            const plans = prepare(frames, transition, runtime.presets, targets.length);
            const compiled = runtime.compileElements(targets, plans, runtime.now());
            if (compiled.some((surface) => surface.plans.some(({ track }) => !Number.isFinite(track.end))))
                throw new RangeError(process.env.NODE_ENV !== 'production' ? 'Item entrances must have finite duration.' : joltErrorCode("JXPP4DL"));
            return (index, settle) => {
                const tracks = plans[index];
                const instant = settle
                    ? tracks.map((plan) => ({
                        ...plan,
                        transition: {
                            ...plan.transition,
                            curve: {
                                type: 'tween',
                                duration: 0,
                                ease: [(t) => t],
                                times: undefined,
                            },
                            delay: 0,
                        },
                    }))
                    : tracks;
                return runtime.play(targets[index], frames, undefined, undefined, [instant]);
            };
        },
        forget: () => {
            if (controller)
                runtime.itemAnimations.delete(controller);
        },
    });
    runtime.itemAnimations.add(controller);
    return controller;
}
import { errorCode as joltErrorCode } from '../../core/error-code.js'
//# sourceMappingURL=items.js.map