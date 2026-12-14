import { resolveHaptic } from '../core/haptic.js';
import { invokeAppKit, reducedMotion } from './appkit-clock.js';
const api = globalThis;
/** AppKit has no acknowledgement of tactile delivery. Limit requests to a
 * pressure-capable contact reported by the current input event. */
export function haptic(style, options = {}) {
    if (typeof style !== 'string' || !resolveHaptic(style))
        throw new TypeError(process.env.NODE_ENV !== 'production' ? 'Unknown haptic style.' : joltErrorCode("JTO3L05"));
    const performer = api.NSHapticFeedbackManager?.defaultPerformer;
    if (!performer)
        return { backend: 'none', status: 'unavailable' };
    if (reducedMotion())
        return { backend: 'feedback', status: 'disabled' };
    const app = api.NSApplication.sharedApplication;
    const view = options.view;
    if (!app.active || (view && (!view.window?.keyWindow || view.hidden)))
        return { backend: 'feedback', status: 'blocked' };
    const event = options.event ?? app.currentEvent;
    if (event?.type !== api.NSEventType.Pressure ||
        !(event.stage > 0) ||
        !api.NSEvent.pressedMouseButtons)
        return { backend: 'feedback', status: 'unavailable' };
    const selector = 'performFeedbackPattern:performanceTime:';
    if (!performer.respondsToSelector(selector))
        return { backend: 'none', status: 'unavailable' };
    invokeAppKit(performer, selector, [
        [api.interop.types.int64, { light: 0, medium: 1, heavy: 2 }[style]],
        [api.interop.types.uint64, 1],
    ]);
    return { backend: 'feedback', status: 'requested' };
}
/** Follow the presented playback time across handle pauses and scope suspension. */
export function arrivalFeedback(view, style, arrival) {
    let elapsed = 0, started = 0, running = false, stopped = false, timer;
    function stop() {
        stopped = true;
        running = false;
        clearTimeout(timer);
    }
    function fire() {
        if (stopped)
            return;
        stop();
        haptic(style, { view });
    }
    return {
        update(held) {
            if (stopped || held === !running)
                return;
            if (held) {
                elapsed += performance.now() - started;
                running = false;
                clearTimeout(timer);
            }
            else {
                running = true;
                started = performance.now();
                timer = setTimeout(fire, Math.max(0, arrival - elapsed));
            }
        },
        stop,
        finish: fire,
    };
}
import { errorCode as joltErrorCode } from '../core/error-code.js'
//# sourceMappingURL=appkit-haptic.js.map