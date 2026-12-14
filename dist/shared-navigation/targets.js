import { Image } from '@nativescript/core';
export function find(page, tag, attachedOnly = false) {
    const matches = [];
    const visit = (view) => {
        // Nested Frames own their own identities and navigation.
        if (view !== page && (view.typeName === 'Frame' || view.typeName === 'Page'))
            return;
        if (view.sharedTransitionTag === tag &&
            !view.sharedTransitionIgnore &&
            (!attachedOnly ||
                (!!view.nativeViewProtected &&
                    (typeof view.getLocationInWindow === 'function'
                        ? view.getLocationInWindow() !== undefined
                        : view.isLoaded))))
            matches.push(view);
        view.eachChildView((child) => (visit(child), true));
    };
    if (page)
        visit(page);
    return matches;
}
export const radius = (view) => typeof view.borderRadius === 'number' ? view.borderRadius : 0;
export function supportedImage(view) {
    return (view instanceof Image &&
        !!view.imageSource &&
        !view.isLoading &&
        (view.stretch === 'aspectFill' || view.stretch === 'aspectFit') &&
        !view.tintColor);
}
export function assertTag(tag) {
    if (typeof tag !== 'string' || !tag.trim())
        throw new TypeError(process.env.NODE_ENV !== 'production' ? 'A nonempty sharedTransitionTag is required.' : joltErrorCode("JXTOUVB"));
}
export function assertNavigate(fn) {
    if (typeof fn !== 'function')
        throw new TypeError(process.env.NODE_ENV !== 'production' ? 'A navigation callback is required.' : joltErrorCode("JCO8PJI"));
}
export function assertBudget(value) {
    if (!Number.isSafeInteger(value) || value <= 0 || value > 32_000_000)
        throw new RangeError(process.env.NODE_ENV !== 'production' ? 'maxSnapshotPixels must be a positive integer at most 32000000.' : joltErrorCode("J9PA1TB"));
}
export function assertVelocity(velocity) {
    if (velocity && (!Number.isFinite(velocity.x) || !Number.isFinite(velocity.y)))
        throw new RangeError(process.env.NODE_ENV !== 'production' ? 'Navigation velocity must contain finite x and y values.' : joltErrorCode("JUCVF6C"));
}
import { errorCode as joltErrorCode } from '../core/error-code.js'
//# sourceMappingURL=targets.js.map