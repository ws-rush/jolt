import { isIOS } from '@nativescript/core';
let override;
/** Internal seam for lifecycle tests. */
export function setBlurFactory(value) {
    override = value;
}
export const createBlur = (view, options) => {
    if (override)
        return override(view, options);
    let native;
    let control;
    if (isIOS) {
        if (typeof JoltBlur === 'undefined')
            throw new Error(process.env.NODE_ENV !== 'production' ? 'Rebuild the native app to install animated blur.' : joltErrorCode("JUI244N"));
        const effect = JoltBlur.attachOptions(view.nativeViewProtected, JSON.stringify(options));
        native = effect;
        control = (time, paused) => effect.controlPaused(time, paused);
    }
    else {
        if (typeof org === 'undefined' ||
            typeof org.rafaelaugusto.jolt.BlurEffect !== 'function')
            throw new Error(process.env.NODE_ENV !== 'production' ? 'Rebuild the native app to install animated blur.' : joltErrorCode("JUI244N"));
        const effect = new org.rafaelaugusto.jolt.BlurEffect(view.nativeViewProtected, options.radius);
        native = effect;
        control = (time, paused) => effect.control(time, paused);
    }
    native.paint(options.amount);
    return {
        paint: (amount) => native.paint(amount),
        play: (track) => native.play(JSON.stringify({
            times: track.times,
            values: track.values,
            duration: track.duration,
            delay: track.delay,
            repeat: track.repeat === Infinity ? -1 : track.repeat,
            reverse: track.reverse,
        })),
        control,
        resize: () => native.resize(),
        snapshot: () => JSON.parse(native.snapshot()),
        dispose: () => native.dispose(),
    };
};
import { errorCode as joltErrorCode } from '../core/error-code.js'
//# sourceMappingURL=native.js.map