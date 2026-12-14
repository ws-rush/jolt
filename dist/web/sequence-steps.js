import { parsePosition } from '../core/sequence.js';
export function sequenceSteps(steps, controlled, prepare) {
    if (!Array.isArray(steps))
        throw new TypeError(process.env.NODE_ENV !== 'production' ? 'Expected an array of timeline steps.' : joltErrorCode("J4WEJU4"));
    return steps.map((step) => {
        if (typeof step === 'function')
            return { step, position: undefined };
        if (!Array.isArray(step)) {
            if (!controlled ||
                !step ||
                typeof step !== 'object' ||
                typeof step.run !== 'function' ||
                Object.keys(step).some((k) => k !== 'run' && k !== 'at'))
                throw new TypeError(process.env.NODE_ENV !== 'production' ? 'Expected a playable timeline factory.' : joltErrorCode("JS15VMH"));
            return { step: step.run, position: parsePosition(step.at) };
        }
        if (step.length < 2 || step.length > 3)
            throw new TypeError(process.env.NODE_ENV !== 'production' ? 'Timeline tuples need target, animation and optional transition.' : joltErrorCode("J69CAXE"));
        const [target, animation, options] = step;
        if (typeof options !== 'object' || options === null)
            return { step: prepare(target, animation, options), position: undefined };
        if (Array.isArray(options))
            throw new TypeError(process.env.NODE_ENV !== 'production' ? 'Invalid timeline transition.' : joltErrorCode("JSR8JY8"));
        const { at, ...transition } = options;
        return { step: prepare(target, animation, transition), position: parsePosition(at) };
    });
}
import { errorCode as joltErrorCode } from '../core/error-code.js'
//# sourceMappingURL=sequence-steps.js.map