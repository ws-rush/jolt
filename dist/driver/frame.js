import { cancelAnimationFrame, requestAnimationFrame, } from '@nativescript/core/animation-frame';
/** NativeScript schedules subsequent frames with CADisplayLink / Choreographer. */
export function frame(callback) {
    const id = requestAnimationFrame(callback);
    return () => cancelAnimationFrame(id);
}
//# sourceMappingURL=frame.js.map