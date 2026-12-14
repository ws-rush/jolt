/** Numeric sample budgets, shared by explicit native/browser property adapters. */
export const propertyLimits = Object.freeze({
    components: 64,
    memberSamples: 262144,
    groupSamples: 1048576,
});
export function checkPropertySamples(samples, components) {
    if (samples * components > propertyLimits.memberSamples)
        throw new RangeError(process.env.NODE_ENV !== 'production' ? 'Property animation exceeds its 262144 sampled-component budget.' : joltErrorCode("JAU3BTJ"));
}
export function checkPropertyGroupSamples(components) {
    if (components > propertyLimits.groupSamples)
        throw new RangeError(process.env.NODE_ENV !== 'production' ? 'Property group exceeds its 1048576 sampled-component budget.' : joltErrorCode("J1JYMVC"));
}
import { errorCode as joltErrorCode } from './error-code.js'
//# sourceMappingURL=property-limits.js.map