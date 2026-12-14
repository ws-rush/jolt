import { Application, isAndroid, isIOS } from '@nativescript/core';
import { reducedMotion } from './config.js';
import { getDriver } from './driver/index.js';
import { resolveHaptic } from './core/haptic.js';
export { resolveHaptic };
const PREPARE_AHEAD = 100;
const MAX_LATENESS = 100;
function androidFeedback(native, style, driver, current) {
    const sdk = android.os.Build.VERSION.SDK_INT;
    const constants = android.view.HapticFeedbackConstants;
    const effect = style === 'heavy'
        ? constants.LONG_PRESS
        : style === 'medium' && sdk >= 23
            ? constants.CONTEXT_CLICK
            : style === 'light' && sdk >= 21
                ? constants.CLOCK_TICK
                : constants.KEYBOARD_TAP;
    return {
        // Animator scale zero must also silence opacity/color feedback when
        // configure({ reducedMotion: 'never' }) keeps a logical track alive.
        enabled: () => !driver.reducedMotion?.(),
        active: () => current() &&
            !!native.getWindowToken() &&
            native.getWindowVisibility() === 0 &&
            native.isShown() &&
            native.hasWindowFocus(),
        // No ignore-setting flags, forced vibration or permission. A false result
        // means the system declined this request; do not retry with a stronger effect.
        fire: () => native.performHapticFeedback(effect) !== false,
    };
}
function iosFeedback(style, current) {
    const styles = { light: 0, medium: 1, heavy: 2 };
    const generator = UIImpactFeedbackGenerator.alloc().initWithStyle(styles[style]);
    return {
        enabled: () => true,
        active: () => current() && UIApplication.sharedApplication.applicationState === 0,
        prepare: () => generator.prepare(),
        fire: () => {
            generator.impactOccurred();
            return true;
        },
    };
}
export function hapticBackend() {
    if (isAndroid)
        return typeof android === 'undefined' ? 'none' : 'feedback';
    return isIOS && typeof UIImpactFeedbackGenerator !== 'undefined' ? 'impact' : 'none';
}
function feedbackFor(view, style, driver) {
    if (isAndroid) {
        if (typeof android === 'undefined' || driver.reducedMotion?.())
            return;
        const native = view.nativeViewProtected;
        if (!native)
            return;
        return androidFeedback(native, style, driver, () => view.isLoaded && view.nativeViewProtected === native);
    }
    if (!isIOS || typeof UIImpactFeedbackGenerator === 'undefined')
        return;
    const native = view.nativeViewProtected;
    return iosFeedback(style, () => view.isLoaded && view.nativeViewProtected === native && !!native?.window);
}
function foregroundFeedback(style, driver) {
    if (!isAndroid)
        return iosFeedback(style, () => true);
    const activity = Application.android?.foregroundActivity;
    const native = activity?.getWindow()?.getDecorView();
    return native ? androidFeedback(native, style, driver, () => true) : undefined;
}
/**
 * One impact on request, under the conditions of the `haptic` transition option.
 *
 * ```ts
 * const { status } = haptic('light', { view: toggle })
 * ```
 */
export function haptic(style, options = {}) {
    if (typeof style !== 'string' || !resolveHaptic(style))
        throw new TypeError(process.env.NODE_ENV !== 'production' ? 'A haptic request needs an impact style.' : joltErrorCode("JH7JHW9"));
    if (options === null || typeof options !== 'object')
        throw new TypeError(process.env.NODE_ENV !== 'production' ? 'Haptic options must be an object.' : joltErrorCode("J3QL1KI"));
    const view = options.view;
    if (view !== undefined && (view === null || typeof view !== 'object'))
        throw new TypeError(process.env.NODE_ENV !== 'production' ? 'Haptic view must be a NativeScript view.' : joltErrorCode("JOXILKZ"));
    const kind = hapticBackend();
    if (kind === 'none')
        return { backend: kind, status: 'unavailable' };
    const driver = getDriver();
    if (reducedMotion() || (isAndroid && driver.reducedMotion?.()))
        return { backend: kind, status: 'disabled' };
    const feedback = view
        ? feedbackFor(view, style, driver)
        : foregroundFeedback(style, driver);
    if (!feedback?.active())
        return { backend: kind, status: 'blocked' };
    return { backend: kind, status: feedback.fire() ? 'requested' : 'blocked' };
}
/** Discrete feedback only: animation playback remains entirely native. */
export function playHaptics(view, tracks, options, driver, startedAt, elapsedTime = () => driver.now() - startedAt) {
    if (!options)
        return;
    const moving = tracks.filter((track) => track.duration > 0 && track.values.some((value) => value !== track.values[0]));
    if (!moving.length)
        return;
    const end = Math.max(...tracks.map((track) => track.end));
    if (!Number.isFinite(end))
        return;
    const delay = Math.min(...moving.map((track) => track.delay));
    const offsets = options.times
        ? options.times.map((time) => delay + (end - delay) * time)
        : [Math.max(...tracks.map((track) => track.arrival))];
    let feedback = feedbackFor(view, options.style, driver);
    if (!feedback)
        return;
    let paused = false;
    let next = 0;
    let cancelPrepare;
    let cancelImpact;
    const cancelTimers = () => {
        cancelPrepare?.();
        cancelImpact?.();
        cancelPrepare = cancelImpact = undefined;
    };
    const cancel = () => {
        cancelPrepare?.();
        cancelImpact?.();
        cancelPrepare = cancelImpact = undefined;
        feedback = undefined;
        view.off('unloaded', cancel);
    };
    const fire = (elapsed = elapsedTime()) => {
        // A busy UI thread can delay timers. Drop stale impacts instead of replaying
        // several old taps at once when it becomes responsive again.
        while (next < offsets.length && offsets[next] <= elapsed) {
            const offset = offsets[next++];
            if (feedback?.enabled() && feedback.active() && elapsed - offset <= MAX_LATENESS)
                feedback.fire();
        }
    };
    const schedule = () => {
        if (paused)
            return;
        if (!feedback?.enabled() || next === offsets.length)
            return cancel();
        if (isAndroid) {
            // Start pending markers together with the visual animators. Chaining a
            // new ValueAnimator from each impact adds another first-frame startup
            // delay, which can wrongly make subsequent points stale at fast scales.
            const markers = new Set();
            cancelImpact = () => {
                for (const release of markers)
                    release();
                markers.clear();
            };
            const arm = (index) => {
                if (!feedback?.enabled())
                    return cancel();
                // Native durations are integer milliseconds; zero completes synchronously.
                const remaining = Math.max(1, offsets[index] - elapsedTime());
                const release = driver.after(remaining, () => {
                    markers.delete(release);
                    if (!feedback || paused)
                        return;
                    if (!feedback.enabled())
                        return cancel();
                    fire();
                    if (next === offsets.length)
                        cancel();
                    else if (next <= index)
                        arm(index);
                });
                markers.add(release);
            };
            for (let index = next; index < offsets.length; index++)
                arm(index);
            return;
        }
        const remaining = offsets[next] - elapsedTime();
        if (feedback.active())
            feedback.prepare?.();
        if (feedback.prepare && remaining > PREPARE_AHEAD) {
            cancelPrepare = driver.after(remaining - PREPARE_AHEAD, () => {
                if (feedback?.active())
                    feedback.prepare?.();
            });
        }
        cancelImpact = driver.after(Math.max(0, remaining), () => {
            fire();
            schedule();
        });
    };
    view.on('unloaded', cancel);
    schedule();
    return {
        cancel,
        pause() {
            paused = true;
            cancelTimers();
        },
        play() {
            if (paused) {
                paused = false;
                schedule();
            }
        },
        seek() {
            cancelTimers();
            while (next < offsets.length && offsets[next] <= elapsedTime())
                next++;
            schedule();
        },
        finish() {
            // Native completion proves that the final frame was reached, even when
            // a scaled/resumed clock sample is one frame behind. Earlier impacts are
            // still judged against the end position, so stale points are not replayed.
            fire(Math.max(end, elapsedTime()));
            cancel();
        },
    };
}
import { errorCode as joltErrorCode } from './core/error-code.js'
//# sourceMappingURL=haptics.js.map