import {} from '@nativescript/core';
import { layout } from '@nativescript/core/utils/layout-helper';
import { isWritingDecoration, radiusKeys, widthKeys, validateDecorationTarget, } from '../decoration.js';
import { androidPlayback } from './android-playback.js';
const playing = new WeakMap();
const ids = { borderRadius: 0, borderWidth: 1, elevation: 2, translationZ: 3 };
export function syncAndroidDecoration(view) {
    for (const handle of playing.get(view)?.values() ?? [])
        handle.target.setValue(handle.target.getValue());
}
export const presentedAndroidDecoration = (view, property) => {
    const target = playing.get(view)?.get(property)?.target;
    return target ? target.getValue() / layout.getDisplayDensity() : undefined;
};
export function playAndroidDecoration(view, track, onEnd) {
    const property = track.property;
    const density = layout.getDisplayDensity();
    const bridge = globalThis;
    let target;
    try {
        target = new bridge.org.rafaelaugusto.jolt.DecorationTarget(view.nativeViewProtected, ids[property], track.values[0] * density, view.borderTopColor?.argb ?? 0);
    }
    catch {
        onEnd(false);
        return {
            cancel() { },
            control() { },
            elapsed: () => 0,
            target: {
                getValue: () => track.to * density,
                setValue() { },
                isSupported: () => false,
                acquire() { },
                release() { },
            },
        };
    }
    const frames = Array.create(android.animation.Keyframe, track.values.length);
    track.values.forEach((value, index) => {
        frames[index] = android.animation.Keyframe.ofFloat(track.times[index], value * density);
    });
    const holders = Array.create(android.animation.PropertyValuesHolder, 1);
    holders[0] = android.animation.PropertyValuesHolder.ofKeyframe('value', frames);
    const animator = android.animation.ObjectAnimator.ofPropertyValuesHolder(target, holders);
    animator.setDuration(Math.max(track.duration, 1));
    animator.setStartDelay(track.delay);
    animator.setInterpolator(new android.view.animation.LinearInterpolator());
    if (track.repeat > 0) {
        animator.setRepeatCount(Number.isFinite(track.repeat)
            ? track.repeat
            : android.animation.ValueAnimator.INFINITE);
        animator.setRepeatMode(track.reverse
            ? android.animation.ValueAnimator.REVERSE
            : android.animation.ValueAnimator.RESTART);
    }
    let stopped = false;
    const changes = [
        ...radiusKeys,
        ...widthKeys,
        'clipPath',
        'cornerShape',
        'boxShadow',
        'androidElevation',
    ].map((name) => `${name}Change`);
    const cleanup = () => {
        if (stopped)
            return;
        stopped = true;
        view.off('unloaded', cancel);
        for (const event of changes)
            view.style.off(event, external);
        target.release();
        if (playing.get(view)?.get(property) === handle)
            playing.get(view)?.delete(property);
    };
    let player;
    const cancel = () => {
        if (!stopped) {
            cleanup();
            player?.cancel();
            onEnd(false);
        }
    };
    const external = (event) => {
        if (isWritingDecoration(view))
            return;
        const own = property === 'borderRadius'
            ? radiusKeys
            : property === 'borderWidth'
                ? widthKeys
                : property === 'elevation'
                    ? ['androidElevation']
                    : [];
        void Promise.resolve().then(() => {
            if (stopped)
                return;
            if (own.some((name) => event.eventName === `${name}Change`))
                return cancel();
            try {
                validateDecorationTarget(view, property);
            }
            catch {
                cancel();
            }
        });
    };
    const handle = {
        target,
        elapsed: () => player?.elapsed() ?? 0,
        control(time, paused, command) {
            player?.control(time, paused, command);
        },
        cancel() {
            cleanup();
            player?.cancel();
        },
    };
    const entries = playing.get(view) ?? new Map();
    playing.set(view, entries);
    entries.set(property, handle);
    view.on('unloaded', cancel);
    for (const event of changes)
        view.style.on(event, external);
    if (target.isSupported()) {
        target.acquire();
        target.setValue(track.values[0] * density);
        player = androidPlayback(animator, track, () => {
            if (!stopped) {
                cleanup();
                onEnd();
            }
        });
    }
    else {
        cleanup();
        onEnd(false);
    }
    return handle;
}
//# sourceMappingURL=android-decoration.js.map