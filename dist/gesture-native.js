import { isIOS } from '@nativescript/core';
import { liveValueInput } from './motion-value.js';
import { nativeLiveNode } from './live-spring-driver.js';
import { retainScrollDelegate } from './driver/ios-scroll-delegate.js';
import { nativeGestureEndpoints } from './gesture-relations-native.js';
import { nativeProbe } from './native-probe.js';
export function createGestureDriver(surface, scroll, values, options, callback) {
    const inputs = values.map(liveValueInput);
    const nodes = inputs.map((input) => nativeLiveNode(input.node));
    const changed = (state, vx, vy) => {
        for (const input of inputs)
            input.changed();
        callback(state, vx, vy);
    };
    const json = JSON.stringify(options);
    if (isIOS) {
        if (typeof JoltGestureSession === 'undefined')
            throw new Error(process.env.NODE_ENV !== 'production' ? 'Rebuild the native app to use gestures().' : joltErrorCode("J21MRQM"));
        if (options.contactEvents &&
            typeof JoltGestureSession.supportsContactEvents !== 'function')
            throw new Error(process.env.NODE_ENV !== 'production' ? 'Rebuild the native app to use gesture contact events and bottomSheet().' : joltErrorCode("JRE8QLB"));
        if (scroll && typeof JoltGestureSession.supportsScrollAdapters !== 'function')
            throw new Error(process.env.NODE_ENV !== 'production' ? 'Rebuild the native app to use scroll handoff adapters.' : joltErrorCode("JHOXO0Q"));
        const [x, y, scale, rotation] = nodes;
        const native = JoltGestureSession.attachScrollXYScaleRotationOptionsOnState(surface.nativeViewProtected, scroll?.nativeViewProtected ?? null, x, y, scale, rotation, json, changed);
        const releaseDelegate = scroll
            ? retainScrollDelegate(scroll, () => native.refreshScrollDelegate())
            : () => { };
        const peers = nativeGestureEndpoints((kind) => native.recognizer(kind));
        return {
            endpoint: peers.endpoint,
            get active() {
                return native.active;
            },
            cancel: () => native.cancel(),
            enabled: (value) => native.setEnabled(value),
            settle: (values, animated) => {
                native.settleXYScaleRotationAnimated(values[0], values[1], values[2], values[3], animated);
                inputs.forEach((input) => input.changed());
            },
            bounds: (settings) => native.updateLeftRightTopBottom(settings.minX, settings.maxX, settings.minY, settings.maxY),
            dispose: () => {
                peers.dispose();
                releaseDelegate();
                native.dispose();
            },
        };
    }
    if (options.contactEvents &&
        !nativeProbe(() => org.rafaelaugusto.jolt.GestureSession.supportsContactEvents()))
        throw new Error(process.env.NODE_ENV !== 'production' ? 'Rebuild the native app to use gesture contact events and bottomSheet().' : joltErrorCode("JRE8QLB"));
    if (scroll &&
        !nativeProbe(() => org.rafaelaugusto.jolt.GestureSession.supportsScrollAdapters()))
        throw new Error(process.env.NODE_ENV !== 'production' ? 'Rebuild the native app to use scroll handoff adapters.' : joltErrorCode("JHOXO0Q"));
    const [x, y, scale, rotation] = nodes;
    const native = new org.rafaelaugusto.jolt.GestureSession(surface.nativeViewProtected, scroll?.nativeViewProtected ?? null, x, y, scale, rotation, json, new org.rafaelaugusto.jolt.GestureSession.Listener({ onState: changed }));
    const peers = nativeGestureEndpoints((kind) => native.recognizer(kind));
    return {
        endpoint: peers.endpoint,
        get active() {
            return native.isActive();
        },
        cancel: () => native.cancel(),
        enabled: (value) => native.setEnabled(value),
        settle: (values, animated) => {
            native.settle(values[0], values[1], values[2], values[3], animated);
            inputs.forEach((input) => input.changed());
        },
        bounds: (settings) => native.updateBounds(settings.minX, settings.maxX, settings.minY, settings.maxY),
        dispose: () => {
            peers.dispose();
            native.dispose();
        },
    };
}
import { errorCode as joltErrorCode } from './core/error-code.js'
//# sourceMappingURL=gesture-native.js.map