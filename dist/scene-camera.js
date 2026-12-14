/// <reference types="@nativescript/types-ios/lib/ios/objc-x86_64/objc!SceneKit" preserve="true" />
import { registerNativeProperty } from './native-property.js';
/** Perspective SCNCamera field of view in degrees (1..179), on its projectionDirection axis. */
export const sceneKitFieldOfView = registerNativeProperty({
    name: 'jolt.scenekit/field-of-view',
    units: ['degrees on the camera projectionDirection axis'],
    platforms: ['ios'],
    spatial: true,
    encode: (value) => [value],
    decode: (values) => values[0],
    validate(value) {
        if (!Number.isFinite(value) || value < 1 || value > 179)
            throw new RangeError(process.env.NODE_ENV !== 'production' ? 'SceneKit field of view needs a finite angle in 1..179 degrees.' : joltErrorCode("JXFMCMX"));
    },
    interpolate: (a, b, t) => Math.max(1, Math.min(179, a + (b - a) * t)),
    create(target) {
        if (typeof JoltReferenceProperties === 'undefined' ||
            typeof JoltReferenceProperties.sceneFieldOfView !== 'function')
            throw new Error(process.env.NODE_ENV !== 'production' ? 'SceneKit field of view requires an updated @rafaelaugusto/jolt-native plugin. Update both packages and rebuild the native app.' : joltErrorCode("JIJ4A65"));
        return JoltReferenceProperties.sceneFieldOfView(target);
    },
});
import { errorCode as joltErrorCode } from './core/error-code.js'
//# sourceMappingURL=scene-camera.js.map