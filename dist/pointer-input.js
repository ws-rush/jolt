import { isIOS } from '@nativescript/core';
/** Observational input only. Each delivered hover event crosses into JavaScript. */
export function pointerInput(view, change) {
    if (isIOS) {
        if (typeof JoltPointerInput === 'undefined')
            throw new Error(process.env.NODE_ENV !== 'production' ? 'Rebuild the iOS app to install pointer input.' : joltErrorCode("JNOVLTM"));
        return (JoltPointerInput.attachChange(view.nativeViewProtected, change) ??
            undefined);
    }
    const native = view.nativeViewProtected;
    let context = native.getContext();
    while (!(context instanceof android.app.Activity) &&
        context instanceof android.content.ContextWrapper) {
        const base = context.getBaseContext();
        if (base === context)
            break;
        context = base;
    }
    if (!(context instanceof android.app.Activity))
        return undefined;
    return new org.rafaelaugusto.jolt.PointerInput(context, native, new org.rafaelaugusto.jolt.PointerInput.Listener({ onPoint: change }));
}
import { errorCode as joltErrorCode } from './core/error-code.js'
//# sourceMappingURL=pointer-input.js.map