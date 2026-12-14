/** Milliseconds the target at `index` waits among `count` targets that start together. */
export function staggerDelay(stagger, index, count) {
    if (stagger === undefined)
        return 0;
    const { each, from = 'first' } = typeof stagger === 'number' ? { each: stagger } : stagger;
    const origin = from === 'first'
        ? 0
        : from === 'last'
            ? count - 1
            : from === 'center'
                ? (count - 1) / 2
                : from;
    return each * Math.abs(index - origin);
}
export function checkStagger(stagger) {
    if (stagger === undefined)
        return stagger;
    const { each, from = 'first' } = typeof stagger === 'number' ? { each: stagger } : stagger;
    if (!Number.isFinite(each) ||
        each < 0 ||
        (typeof from === 'number'
            ? !Number.isFinite(from)
            : from !== 'first' && from !== 'last' && from !== 'center'))
        throw new RangeError(process.env.NODE_ENV !== 'production' ? 'Stagger requires finite nonnegative each and a valid origin.' : joltErrorCode("J6T94LO"));
    return stagger;
}
/**
 * Delays for the targets that enter in one pass, in arrival order. A target that
 * enters alone starts at once; the origin counts within the pass.
 */
export function arrivalDelays(stagger, count) {
    return Array.from({ length: count }, (_, index) => staggerDelay(stagger, index, count));
}
import { errorCode as joltErrorCode } from './error-code.js'
//# sourceMappingURL=stagger.js.map