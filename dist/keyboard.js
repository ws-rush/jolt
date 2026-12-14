import { Application, isAndroid, isIOS } from '@nativescript/core';
import { layout } from '@nativescript/core/utils/layout-helper';
import { animate, stop, toView } from './animate.js';
const BEGIN_FROM_CURRENT_STATE = 4;
const IOS_KEYBOARD_CURVE = 7;
// Measured: Core Animation plays the keyboard's spring (stiffness 1000, mass 3) critically damped in 500 ms.
const iosKeyboard = {
    type: 'spring',
    stiffness: 1000,
    mass: 3,
    damping: 2 * Math.sqrt(3000),
};
const iosCurves = ['easeInOut', 'easeIn', 'easeOut', 'linear'];
// Before Android 11 nothing reports the keyboard's timing. Measured on an Android 9 emulator,
// its window fades and slides into place in about 150 ms, decelerating, and leaves as quickly.
const LEGACY_DURATION = 150;
const legacyShow = { duration: LEGACY_DURATION, ease: 'quadOut' };
const legacyHide = { duration: LEGACY_DURATION, ease: 'quadIn' };
const legacy = () => isAndroid && android.os.Build.VERSION.SDK_INT < 30;
const hidden = Object.freeze({
    visible: false,
    height: 0,
    duration: 0,
    transition: { duration: 0 },
});
const listeners = new Set();
let state = hidden;
let unwatch;
/**
 * Calls back whenever the keyboard shows, hides or changes height, with how much
 * of the window it covers and its timing. Returns a cleanup function.
 *
 * ```ts
 * const off = onKeyboard(({ visible, transition }) => {
 *   animate(header, { scale: visible ? 0.8 : 1 }, transition)
 * })
 * ```
 */
export function onKeyboard(callback) {
    if (typeof callback !== 'function')
        throw new TypeError(process.env.NODE_ENV !== 'production' ? 'onKeyboard() takes a callback.' : joltErrorCode("J0W8FAI"));
    const listener = (keyboard) => callback(keyboard);
    if (listeners.size === 0) {
        state = hidden;
        unwatch = isIOS ? watchIOS() : isAndroid ? watchAndroid() : undefined;
    }
    listeners.add(listener);
    return () => {
        if (!listeners.delete(listener) || listeners.size > 0)
            return;
        unwatch?.();
        unwatch = undefined;
    };
}
/** The last state reported while someone listens. */
export function currentKeyboard() {
    return state;
}
function update(height, duration, transition) {
    if (height === state.height)
        return;
    state = Object.freeze({ visible: height > 0, height, duration, transition });
    for (const listener of [...listeners])
        listener(state);
}
/** Top of the keyboard area covering the bottom of this window and target. */
function dockedTop(frame, bounds, target = bounds) {
    const bottom = bounds.origin.y + bounds.size.height;
    const left = Math.max(bounds.origin.x, target.origin.x, frame.origin.x);
    const right = Math.min(bounds.origin.x + bounds.size.width, target.origin.x + target.size.width, frame.origin.x + frame.size.width);
    if (right > left &&
        frame.size.height > 0 &&
        frame.origin.y < bottom &&
        frame.origin.y + frame.size.height >= bottom - 0.5)
        return Math.max(bounds.origin.y, frame.origin.y);
}
function watchIOS() {
    const name = UIKeyboardWillChangeFrameNotification;
    const observer = Application.ios.addNotificationObserver(name, (notification) => {
        const info = notification.userInfo;
        const window = Application.ios.window;
        const end = info?.objectForKey(UIKeyboardFrameEndUserInfoKey)?.CGRectValue;
        if (!info || !window || !end)
            return;
        const frame = window.convertRectFromWindow(end, null);
        const top = dockedTop(frame, window.bounds);
        const reported = numberIn(info, UIKeyboardAnimationDurationUserInfoKey) * 1000;
        const curve = numberIn(info, UIKeyboardAnimationCurveUserInfoKey);
        const height = top === undefined ? 0 : window.bounds.origin.y + window.bounds.size.height - top;
        if (!reported)
            return update(height, 0, { duration: 0 });
        if (curve === IOS_KEYBOARD_CURVE)
            return update(height, 500, iosKeyboard);
        update(height, reported, {
            duration: reported,
            ease: iosCurves[curve] ?? 'easeInOut',
        });
    });
    return () => Application.ios.removeNotificationObserver(observer, name);
}
function watchAndroid() {
    const density = layout.getDisplayDensity();
    let observer;
    let stopped = false;
    const attach = () => {
        Application.off(Application.launchEvent, attach);
        if (stopped || observer)
            return;
        const activity = Application.android.foregroundActivity ?? Application.android.startActivity;
        const root = activity?.getWindow()?.getDecorView();
        if (!root)
            return;
        try {
            observer = legacy()
                ? new org.rafaelaugusto.jolt.KeyboardFrame(root, new org.rafaelaugusto.jolt.KeyboardFrame.Listener({
                    onChange: (height) => update(height / density, LEGACY_DURATION, height ? legacyShow : legacyHide),
                }))
                : new org.rafaelaugusto.jolt.KeyboardObserver(root, new org.rafaelaugusto.jolt.KeyboardObserver.Listener({
                    onChange: (height, duration, curve) => update(height / density, duration, duration
                        ? { duration, ease: curve ? sampled(curve) : 'linear' }
                        : { duration: 0 }),
                }));
        }
        catch {
            // A JS-only update cannot install the native plugin.
            return;
        }
        observer.attach();
        const height = observer.height() / density;
        if (height > 0)
            state = Object.freeze({ ...hidden, visible: true, height });
    };
    if (Application.android.foregroundActivity ?? Application.android.startActivity)
        attach();
    else
        Application.on(Application.launchEvent, attach);
    return () => {
        stopped = true;
        Application.off(Application.launchEvent, attach);
        observer?.detach();
        observer = undefined;
    };
}
function sampled(curve) {
    const values = Array.from({ length: curve.length }, (_, i) => curve[i]);
    const last = values.length - 1;
    if (last < 1)
        return (progress) => progress;
    return (progress) => {
        const position = Math.min(Math.max(progress, 0), 1) * last;
        const index = Math.min(Math.floor(position), last - 1);
        return values[index] + (values[index + 1] - values[index]) * (position - index);
    };
}
/**
 * Lifts the view by its overlap with the software keyboard, at the keyboard's
 * own speed and curve, and lets it back down when the keyboard hides.
 * Returns a function that removes the effect.
 *
 * ```ts
 * const release = followKeyboard(composer)
 * followKeyboard(sendButton, { offset: 12 })
 * ```
 */
export function followKeyboard(target, options = {}) {
    const view = toView(target);
    const offset = options.offset ?? 0;
    if (!Number.isFinite(offset))
        throw new RangeError(process.env.NODE_ENV !== 'production' ? 'Keyboard offset must be finite.' : joltErrorCode("JPOXQMM"));
    if (isIOS)
        return followIOS(view, offset);
    if (isAndroid)
        return followAndroid(view, offset);
    return () => { };
}
function followIOS(view, offset) {
    let disposed = false;
    let current = 0;
    const onKeyboard = (notification) => {
        if (disposed || !view.isLoaded)
            return;
        const native = view.nativeViewProtected;
        const window = native?.window;
        const info = notification.userInfo;
        if (!native || !window || !info)
            return;
        const end = info.objectForKey(UIKeyboardFrameEndUserInfoKey)?.CGRectValue;
        if (!end)
            return;
        const keyboard = window.convertRectFromWindow(end, null);
        const frame = native.convertRectToView(native.bounds, window);
        const top = dockedTop(keyboard, window.bounds, frame);
        const bottom = frame.origin.y + frame.size.height - view.translateY;
        const overlap = top === undefined ? 0 : Math.max(0, bottom + offset - top);
        if (overlap === current)
            return;
        current = overlap;
        stop(view, ['y']);
        const apply = () => {
            view.translateY = overlap ? -overlap : 0;
        };
        const duration = numberIn(info, UIKeyboardAnimationDurationUserInfoKey);
        if (!duration)
            return apply();
        const curve = numberIn(info, UIKeyboardAnimationCurveUserInfoKey);
        // The keyboard's curve is private; shifted into the options it still applies.
        UIView.animateWithDurationDelayOptionsAnimationsCompletion(duration, 0, ((curve << 16) | BEGIN_FROM_CURRENT_STATE), apply, () => { });
    };
    const observer = Application.ios.addNotificationObserver(UIKeyboardWillChangeFrameNotification, onKeyboard);
    const cleanup = () => {
        if (disposed)
            return;
        disposed = true;
        Application.ios.removeNotificationObserver(observer, UIKeyboardWillChangeFrameNotification);
        view.off('unloaded', cleanup);
        if (current)
            view.translateY = 0;
    };
    view.on('unloaded', cleanup);
    return cleanup;
}
function followAndroid(view, offset) {
    if (legacy())
        return followLegacy(view, offset);
    const density = layout.getDisplayDensity();
    let disposed = false;
    let follower;
    const attach = () => {
        if (disposed || follower)
            return;
        const native = view.nativeViewProtected;
        if (!native)
            return;
        try {
            follower = new org.rafaelaugusto.jolt.KeyboardFollower(native, offset * density, new org.rafaelaugusto.jolt.KeyboardFollower.Listener({
                onStart: () => stop(view, ['y']),
                onSettled: (translation) => {
                    view.translateY = translation / density;
                },
            }));
        }
        catch {
            // A JS-only update cannot install the native plugin. Leave the platform's resize in place.
            return;
        }
        follower.attach();
    };
    const cleanup = () => {
        if (disposed)
            return;
        disposed = true;
        view.off('loaded', attach);
        view.off('unloaded', cleanup);
        if (follower) {
            follower.detach();
            follower = undefined;
            view.translateY = 0;
        }
    };
    view.on('loaded', attach);
    view.on('unloaded', cleanup);
    if (view.isLoaded)
        attach();
    return cleanup;
}
/** Android 7 to 10: no frame-by-frame progress, so the view animates with the keyboard's usual timing. */
function followLegacy(view, offset) {
    const density = layout.getDisplayDensity();
    let disposed = false;
    let follower;
    const attach = () => {
        if (disposed || follower)
            return;
        const native = view.nativeViewProtected;
        if (!native)
            return;
        try {
            follower = new org.rafaelaugusto.jolt.KeyboardFrameFollower(native, offset * density, new org.rafaelaugusto.jolt.KeyboardFrameFollower.Listener({
                onMove: (from, to, keyboard) => {
                    stop(view, ['y']);
                    view.translateY = from / density;
                    animate(view, { y: to / density }, keyboard ? legacyShow : legacyHide);
                },
            }));
        }
        catch {
            // A JS-only update cannot install the native plugin. Leave the platform's resize in place.
            return;
        }
        follower.attach();
    };
    const cleanup = () => {
        if (disposed)
            return;
        disposed = true;
        view.off('loaded', attach);
        view.off('unloaded', cleanup);
        if (follower) {
            follower.detach();
            follower = undefined;
            stop(view, ['y']);
            view.translateY = 0;
        }
    };
    view.on('loaded', attach);
    view.on('unloaded', cleanup);
    if (view.isLoaded)
        attach();
    return cleanup;
}
/** The runtime hands NSNumber values over as plain numbers. */
function numberIn(info, key) {
    const value = info.objectForKey(key);
    if (typeof value === 'number')
        return value;
    return value?.doubleValue ?? 0;
}
import { errorCode as joltErrorCode } from './core/error-code.js'
//# sourceMappingURL=keyboard.js.map