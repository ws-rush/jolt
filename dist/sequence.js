import { timeScale } from './config.js';
import { getDriver } from './driver/index.js';
import { isDecorationProperty } from './core/decoration.js';
import { decorations } from './extensions.js';
import { animate, startingValues, toViews } from './animate.js';
import { stopView } from './engine.js';
import { composePrepared, parsePosition } from './core/sequence.js';
import { valueHooks } from './value-hooks.js';
import { writeValue } from './properties.js';
/** Overlapping steps with a shared pause/resume control, including pending launches. */
export function timeline(steps) {
    return compose(steps, true);
}
/**
 * By default a step starts once the previous one looks done. `at` can overlap
 * that arrival, share the previous start, or select an absolute timeline time.
 * Views in later steps take their first absolute keyframe right away, so a title
 * that fades in third doesn't show up before its turn. Relative and null keyframes
 * read the current value when their step starts.
 *
 * ```ts
 * await sequence([
 *   [logo, 'popIn'],
 *   [title, 'fadeInUp', { at: '-150' }],
 *   [buttons, 'fadeInUp', { stagger: 50, at: '<' }],
 * ])
 * ```
 */
export function sequence(steps) {
    return compose(steps, false);
}
function compose(steps, controlled) {
    const prepared = steps.map((step) => {
        if (typeof step === 'function')
            return { step, position: undefined };
        if (!Array.isArray(step)) {
            const descriptor = step;
            if (typeof descriptor.run !== 'function')
                throw new TypeError(process.env.NODE_ENV !== 'production' ? 'A timeline step needs a run() factory.' : joltErrorCode("JMECMPX"));
            return { step: descriptor.run, position: parsePosition(descriptor.at) };
        }
        const [target, animation, options] = step;
        if (typeof options !== 'object' || options === null)
            return { step, position: undefined };
        const { at, ...transition } = options;
        const position = parsePosition(at);
        return { step: [target, animation, transition], position };
    });
    applyStartingValues(prepared
        .map(({ step }) => step)
        .filter((step) => typeof step === 'function' || !valueHooks.current?.is(step[0])));
    return composePrepared(prepared.map(({ step, position }) => ({
        position,
        step: typeof step === 'function'
            ? step
            : () => animate(...step),
    })), controlled, { driver: getDriver(), slowdown: 1 / timeScale() });
}
function applyStartingValues(steps) {
    const claimed = new Map();
    for (const step of steps) {
        if (typeof step === 'function')
            continue;
        const [target, animation, options] = step;
        const starts = startingValues(animation, options);
        for (const view of toViews(target)) {
            for (const property of starts.keys())
                if (isDecorationProperty(property))
                    decorations(property).validateTarget(view, property);
            let properties = claimed.get(view);
            if (!properties)
                claimed.set(view, (properties = new Set()));
            const fresh = [...starts].filter(([property, value]) => !properties.has(property) && value !== null);
            stopView(view, fresh.map(([property]) => property));
            for (const [property, value] of fresh) {
                if (value !== null)
                    writeValue(view, property, value);
            }
            getDriver().sync?.(view);
            for (const property of starts.keys())
                properties.add(property);
        }
    }
}
import { errorCode as joltErrorCode } from './core/error-code.js'
//# sourceMappingURL=sequence.js.map