import { isIOS } from '@nativescript/core';
export const probeProperties = [
    'x',
    'y',
    'scaleX',
    'scaleY',
    'rotate',
    'rotateX',
    'rotateY',
    'opacity',
];
/** Cost measurement uses a finer clock than Android's integer animation time. */
export function inspectorCostTime() {
    if (typeof CACurrentMediaTime === 'function')
        return CACurrentMediaTime() * 1000;
    if (typeof java !== 'undefined')
        return java.lang.System.nanoTime() / 1e6;
    return Date.now();
}
export function startProbe(view, capacity, hertz) {
    const native = view.nativeViewProtected;
    if (!native || !view.isLoaded)
        throw new Error(process.env.NODE_ENV !== 'production' ? 'Select a loaded native view.' : joltErrorCode("J7NQPS3"));
    const probe = isIOS
        ? JoltMotionProbe.startViewCapacityHertz(native, capacity, hertz)
        : org.rafaelaugusto.jolt.MotionProbe.start(native, capacity, hertz);
    return {
        drain: () => JSON.parse(probe.drain()),
        dispose: () => probe.dispose(),
    };
}
export function activeNativeProbes() {
    return isIOS
        ? JoltMotionProbe.activeCount()
        : org.rafaelaugusto.jolt.MotionProbe.activeCount();
}
import { errorCode as joltErrorCode } from '../core/error-code.js'
//# sourceMappingURL=probe.js.map