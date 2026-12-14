import { isIOS } from '@nativescript/core';
export function capture(view, image, radius, budget) {
    const Native = isIOS
        ? typeof JoltSharedLayoutFlight === 'undefined'
            ? undefined
            : JoltSharedLayoutFlight
        : org.rafaelaugusto.jolt.SharedLayoutFlight;
    if (!Native)
        throw new Error(process.env.NODE_ENV !== 'production' ? 'Rebuild the native app to use sharedLayout().' : joltErrorCode("JT1HDDB"));
    const flight = isIOS
        ? Native.captureImageRadiusMaxPixels(view.nativeViewProtected, image, radius, budget)
        : Native.capture(view.nativeViewProtected, image, radius, budget);
    if (!flight)
        return;
    const ios = isIOS ? flight : undefined;
    const android = isIOS
        ? undefined
        : flight;
    const A = Native;
    const handle = {
        prepareExit: () => flight.prepareExit(),
        holdPage: (page, budget) => ios
            ? ios.holdPageMaxPixels(page.nativeViewProtected, budget)
            : android.holdPage(page.nativeViewProtected, budget),
        fade: (duration, done) => ios
            ? ios.fadeOnEnd(duration, done)
            : android.fade(duration, new A.Listener({ onEnd: done })),
        pixels: () => flight.pixels(),
        state: () => flight.state(),
        prepare: (target, image, radius, budget) => ios
            ? ios.prepareImageRadiusMaxPixels(target.nativeViewProtected, image, radius, budget)
            : android.prepare(target.nativeViewProtected, image, radius, budget),
        freeze: (budget) => flight.freeze(budget),
        play: (json, done) => ios
            ? ios.playOnEnd(json, done)
            : android.play(json, new A.Listener({ onEnd: done })),
        dispose: () => flight.dispose(),
    };
    if (android) {
        handle.hideTarget = (target) => android.hideTarget(target.nativeViewProtected);
        handle.releaseTargets = () => android.releaseTargets();
    }
    return handle;
}
/** Static decoded Image content; native crop coordinates animate with the moving clip. */
export function captureNavigationImage(view, radius, budget, clipped = false) {
    const Native = isIOS
        ? typeof JoltSharedLayoutFlight === 'undefined'
            ? undefined
            : JoltSharedLayoutFlight
        : org.rafaelaugusto.jolt.SharedLayoutFlight;
    let flight;
    if (isIOS) {
        const IOS = Native;
        if (!IOS?.captureNavigationImageRadiusMaxPixels)
            throw new Error(process.env.NODE_ENV !== 'production' ? 'Rebuild the native app to use sharedNavigation().' : joltErrorCode("J623RSR"));
        flight = clipped
            ? IOS.captureClippedNavigationImageRadiusMaxPixels(view.nativeViewProtected, radius, budget)
            : IOS.captureNavigationImageRadiusMaxPixels(view.nativeViewProtected, radius, budget);
    }
    else {
        const A = Native;
        if (!A?.captureNavigationImage)
            throw new Error(process.env.NODE_ENV !== 'production' ? 'Rebuild the native app to use sharedNavigation().' : joltErrorCode("J623RSR"));
        flight = clipped
            ? A.captureClippedNavigationImage(view.nativeViewProtected, radius, budget)
            : A.captureNavigationImage(view.nativeViewProtected, radius, budget);
    }
    if (!flight)
        return;
    const ios = isIOS ? flight : undefined;
    const android = isIOS
        ? undefined
        : flight;
    const A = Native;
    const handle = {
        holdPage: (page, budget) => ios
            ? ios.holdPageMaxPixels(page.nativeViewProtected, budget)
            : android.holdPage(page.nativeViewProtected, budget),
        fade: (duration, done) => ios
            ? ios.fadeOnEnd(duration, done)
            : android.fade(duration, new A.Listener({ onEnd: done })),
        pixels: () => flight.pixels(),
        state: () => flight.state(),
        prepare: (target, _image, radius, budget) => ios
            ? ios.prepareNavigationImageRadiusMaxPixels(target.nativeViewProtected, radius, budget)
            : android.prepareNavigationImage(target.nativeViewProtected, radius, budget),
        freeze: () => false,
        play: (json, done) => ios
            ? ios.playOnEnd(json, done)
            : android.play(json, new A.Listener({ onEnd: done })),
        dispose: () => flight.dispose(),
    };
    if (android) {
        handle.hideTarget = (target) => android.hideTarget(target.nativeViewProtected);
        handle.releaseTargets = () => android.releaseTargets();
    }
    return handle;
}
import { errorCode as joltErrorCode } from '../core/error-code.js'
//# sourceMappingURL=native.js.map