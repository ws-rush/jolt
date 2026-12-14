import { resolveGradientText, } from '../core/gradient-text.js';
import { Application, Label } from '@nativescript/core';
import { toView } from '../animate.js';
import { parseColor } from '../color.js';
import { onReducedMotion, reducedMotion } from '../config.js';
import { TimedAnimation } from '../timed-animation.js';
import { createTrack } from '../track.js';
import { resolveTransition } from '../transition.js';
import { createTextPainter } from './native.js';
const owners = new WeakMap();
const styleEvents = [
    'fontSize',
    'fontFamily',
    'fontWeight',
    'fontStyle',
    'textAlignment',
    'letterSpacing',
    'lineHeight',
    'textTransform',
    'textDecoration',
    'whiteSpace',
    'color',
].map((name) => name + 'Change');
/** Plain native Label text, including multiline shaping. Formatted spans remain outside this API. */
export function gradientText(target, options) {
    const view = toView(target);
    if (!(view instanceof Label))
        throw new TypeError(process.env.NODE_ENV !== 'production' ? 'gradientText requires a NativeScript Label.' : joltErrorCode("J7RRVJD"));
    if (view.formattedText)
        throw new TypeError(process.env.NODE_ENV !== 'production' ? 'gradientText does not support formattedText spans.' : joltErrorCode("JCKBV0N"));
    if (owners.has(view))
        throw new Error(process.env.NODE_ENV !== 'production' ? 'This label already owns gradient text.' : joltErrorCode("JTNU5MJ"));
    const { paint, direction } = resolveGradientText(options, parseColor);
    let disposed = false, suspended = false, background = Application.suspended, resumePlayback = false;
    let painter, native, active, pendingTrack;
    let queued = false, started = false;
    const held = () => suspended || background;
    const hold = () => {
        if (active && !active.paused) {
            resumePlayback = true;
            active.pause();
        }
    };
    const continuePlayback = () => {
        if (!held() && painter && resumePlayback) {
            resumePlayback = false;
            active?.play();
        }
    };
    const releasePainter = () => {
        painter?.dispose();
        painter = undefined;
        native = undefined;
    };
    const refresh = () => {
        queued = false;
        if (disposed || !view.isLoaded || !view.nativeViewProtected)
            return;
        if (view.formattedText) {
            controller.stop();
            releasePainter();
            return;
        }
        if (native && native !== view.nativeViewProtected) {
            controller.stop();
            releasePainter();
        }
        if (!painter) {
            painter = createTextPainter(view, paint);
            native = view.nativeViewProtected;
            if (active && pendingTrack) {
                if (pendingTrack.end > 0 && !reducedMotion())
                    painter.play(pendingTrack);
                if (!active.done) {
                    active.seekTime(started ? active.time : 0);
                    started = true;
                    active.start();
                    if (held())
                        hold();
                }
            }
        }
        else {
            painter.refresh();
            if (active)
                painter.control(active.time, active.paused);
        }
        continuePlayback();
    };
    const invalidate = () => {
        if (queued || disposed)
            return;
        queued = true;
        void Promise.resolve().then(refresh);
    };
    const unload = () => {
        if (held())
            hold();
        else
            controller.stop();
        releasePainter();
    };
    const appSuspend = () => {
        background = true;
        hold();
    };
    const appResume = () => {
        background = false;
        refresh();
        continuePlayback();
    };
    const controller = {
        get disposed() {
            return disposed;
        },
        get suspended() {
            return suspended;
        },
        play(transition = { duration: 1200, ease: 'linear' }) {
            if (disposed)
                throw new Error(process.env.NODE_ENV !== 'production' ? 'Gradient text is disposed.' : joltErrorCode("JXPUOG3"));
            const track = createTrack('x', direction === 'left' ? [1, 0] : [0, 1], resolveTransition(transition, 'x', 2), 0);
            controller.stop();
            const animation = new TimedAnimation(track.end, track.arrival, (time, paused) => painter?.control(time, paused), () => {
                painter?.stop();
                if (active === animation) {
                    active = undefined;
                    pendingTrack = undefined;
                }
            });
            active = animation;
            pendingTrack = track;
            try {
                refresh();
                if (painter && active === animation) {
                    if (!reducedMotion() && track.end > 0)
                        painter.play(track);
                    if (!started)
                        animation.seekTime(0);
                    started = true;
                    animation.start();
                    if (held())
                        hold();
                }
            }
            catch (error) {
                animation.stop();
                throw error;
            }
            return animation;
        },
        suspend() {
            if (!disposed) {
                suspended = true;
                hold();
            }
        },
        resume() {
            if (!disposed) {
                suspended = false;
                continuePlayback();
            }
        },
        stop() {
            active?.stop();
            active = undefined;
            pendingTrack = undefined;
            resumePlayback = false;
            started = false;
            painter?.stop();
        },
        refresh: invalidate,
        snapshot: () => ({
            attached: !!painter,
            maskBytes: painter?.bytes() ?? 0,
            playing: !!active && !active.paused,
        }),
        dispose() {
            if (disposed)
                return;
            disposed = true;
            controller.stop();
            releasePainter();
            offReduced();
            view.off('loaded', invalidate);
            view.off('layoutChanged', invalidate);
            view.off('unloaded', unload);
            view.off('textChange', invalidate);
            view.off('formattedTextChange', invalidate);
            styleEvents.forEach((event) => view.style.off(event, invalidate));
            Application.off(Application.suspendEvent, appSuspend);
            Application.off(Application.resumeEvent, appResume);
            owners.delete(view);
        },
    };
    const offReduced = onReducedMotion((value) => {
        if (value)
            controller.stop();
    });
    owners.set(view, controller);
    view.on('loaded', invalidate);
    view.on('layoutChanged', invalidate);
    view.on('unloaded', unload);
    view.on('textChange', invalidate);
    view.on('formattedTextChange', invalidate);
    styleEvents.forEach((event) => view.style.on(event, invalidate));
    Application.on(Application.suspendEvent, appSuspend);
    Application.on(Application.resumeEvent, appResume);
    try {
        refresh();
    }
    catch (error) {
        controller.dispose();
        throw error;
    }
    return controller;
}
import { errorCode as joltErrorCode } from '../core/error-code.js'
//# sourceMappingURL=index.js.map