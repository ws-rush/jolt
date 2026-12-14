import { isIOS } from '@nativescript/core';
let override;
/** Internal test seam; not exported from the physics entry. */
export function setCircleFactory(factory) {
    override = factory;
}
export const createCircleDriver = (container, views, options) => {
    if (override)
        return override(container, views, options);
    if (isIOS) {
        if (typeof JoltCircleWorld === 'undefined')
            throw new Error(process.env.NODE_ENV !== 'production' ? 'Rebuild the native app to use physicsWorld().' : joltErrorCode("J3JM69J"));
        const native = JoltCircleWorld.createOptions(container.nativeViewProtected, JSON.stringify(options));
        try {
            if (typeof native.attachOptions !== 'function')
                throw new Error(process.env.NODE_ENV !== 'production' ? 'Rebuild the native app to use physics attachments.' : joltErrorCode("JQULIG0"));
            if (options.bodies.some((b) => b.drag) &&
                typeof native.supportsPointerSpring !== 'function')
                throw new Error(process.env.NODE_ENV !== 'production' ? 'Rebuild the native app to use spring dragging.' : joltErrorCode("JULGYD7"));
            views.forEach((v, i) => native.connectIndex(v.nativeViewProtected, i));
        }
        catch (e) {
            native.dispose();
            throw e;
        }
        return {
            enabled: (v) => native.setEnabled(v),
            resize: (w, h) => native.resizeHeight(w, h),
            impulse: (i, x, y) => native.impulseXY(i, x, y),
            attach: (i, options) => native.attachOptions(i, JSON.stringify(options)),
            spring: (i, options) => {
                if (typeof native.springOptions !== 'function')
                    throw new Error(process.env.NODE_ENV !== 'production' ? 'Rebuild the native app to use body springs.' : joltErrorCode("J432BBL"));
                native.springOptions(i, JSON.stringify(options));
            },
            snapTo: (i, target) => native.snapToTarget(i, target),
            reset: () => native.reset(),
            snapshot: () => JSON.parse(native.snapshot()),
            dispose: () => native.dispose(),
        };
    }
    if (typeof org === 'undefined' ||
        typeof org.rafaelaugusto.jolt.CircleWorld !== 'function')
        throw new Error(process.env.NODE_ENV !== 'production' ? 'Rebuild the native app to use physicsWorld().' : joltErrorCode("J3JM69J"));
    const native = new org.rafaelaugusto.jolt.CircleWorld(container.nativeViewProtected, JSON.stringify(options));
    try {
        if (typeof native.attach !== 'function')
            throw new Error(process.env.NODE_ENV !== 'production' ? 'Rebuild the native app to use physics attachments.' : joltErrorCode("JQULIG0"));
        if (options.bodies.some((b) => b.drag) &&
            typeof native.supportsPointerSpring !== 'function')
            throw new Error(process.env.NODE_ENV !== 'production' ? 'Rebuild the native app to use spring dragging.' : joltErrorCode("JULGYD7"));
        views.forEach((v, i) => native.connect(v.nativeViewProtected, i));
    }
    catch (e) {
        native.dispose();
        throw e;
    }
    return {
        enabled: (v) => native.setEnabled(v),
        resize: (w, h) => native.resize(w, h),
        impulse: (i, x, y) => native.impulse(i, x, y),
        attach: (i, options) => native.attach(i, JSON.stringify(options)),
        spring: (i, options) => {
            if (typeof native.spring !== 'function')
                throw new Error(process.env.NODE_ENV !== 'production' ? 'Rebuild the native app to use body springs.' : joltErrorCode("J432BBL"));
            native.spring(i, JSON.stringify(options));
        },
        snapTo: (i, target) => native.snapTo(i, target),
        reset: () => native.reset(),
        snapshot: () => JSON.parse(native.snapshot()),
        dispose: () => native.dispose(),
    };
};
import { errorCode as joltErrorCode } from '../core/error-code.js'
//# sourceMappingURL=native.js.map