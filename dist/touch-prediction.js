import { isIOS, } from '@nativescript/core';
import { layout } from '@nativescript/core/utils/layout-helper';
const none = { x: 0, y: 0 };
const predicts = () => isIOS || android.os.Build.VERSION.SDK_INT >= 23;
/** Throws when the app binary cannot predict touches; call it before attaching anything. */
export function checkTouchPrediction() {
    if (isIOS) {
        if (typeof JoltTouchPrediction === 'undefined')
            throw new Error(process.env.NODE_ENV !== 'production' ? 'Rebuild the iOS app to use touch prediction.' : joltErrorCode("JDR7KG7"));
        return;
    }
    if (!predicts())
        return;
    if (typeof androidx === 'undefined' ||
        !androidx.input
            ?.motionprediction)
        throw new Error(process.env.NODE_ENV !== 'production' ? "Touch prediction on Android needs the androidx.input:input-motionprediction dependency in the app's app.gradle." : joltErrorCode("JWFDT8W"));
    if (typeof org.rafaelaugusto?.jolt?.TouchPrediction !== 'function')
        throw new Error(process.env.NODE_ENV !== 'production' ? 'Rebuild the Android app to use touch prediction.' : joltErrorCode("J4BBDST"));
}
/**
 * Predicted touch positions from UIKit (`predictedTouches(for:)`) or androidx.input
 * (`MotionEventPredictor`). Android before 6.0 has no predictor and reports zero.
 */
export function touchPrediction(view) {
    const native = view.nativeViewProtected;
    if (isIOS) {
        const prediction = JoltTouchPrediction.attachToView(native);
        return {
            touch() { },
            offset: () => ({ x: prediction.offsetX, y: prediction.offsetY }),
            dispose: () => prediction.detach(),
        };
    }
    if (!predicts())
        return { touch() { }, offset: () => none, dispose() { } };
    const prediction = new org.rafaelaugusto.jolt.TouchPrediction(native);
    const density = layout.getDisplayDensity();
    return {
        touch(event) {
            const motion = event.android;
            if (motion?.getActionMasked() === android.view.MotionEvent.ACTION_DOWN)
                prediction.record(motion);
        },
        offset(event) {
            const motion = event.android?.current;
            if (!motion)
                return none;
            const offset = prediction.offset(motion);
            return { x: offset[0] / density, y: offset[1] / density };
        },
        dispose() { },
    };
}
import { errorCode as joltErrorCode } from './core/error-code.js'
//# sourceMappingURL=touch-prediction.js.map