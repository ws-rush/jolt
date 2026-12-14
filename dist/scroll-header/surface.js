import { GridLayout, isAndroid } from '@nativescript/core';
/** Native Android pull recognition above the list; retains Core layout and touch listeners. */
export class ScrollHeaderSurface extends GridLayout {
    createNativeView() {
        if (!isAndroid)
            return super.createNativeView();
        if (typeof org.rafaelaugusto.jolt.ScrollHeaderSurface !== 'function')
            throw new Error(process.env.NODE_ENV !== 'production' ? 'Rebuild the native app to use ScrollHeaderSurface.' : joltErrorCode("JUXDMZO"));
        return new org.rafaelaugusto.jolt.ScrollHeaderSurface(this._context);
    }
}
import { errorCode as joltErrorCode } from '../core/error-code.js'
//# sourceMappingURL=surface.js.map