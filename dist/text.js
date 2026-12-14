import { stopIOSColorText } from './driver/ios-color.js';
import { Application, Label, isAndroid, isIOS } from '@nativescript/core';
import { layout } from '@nativescript/core/utils/layout-helper';
import { textProperty, formattedTextProperty } from '@nativescript/core/ui/text-base';
import { toView } from './animate.js';
import { reducedMotion, timeScale } from './config.js';
import { holdLayer, releaseLayer } from './effect-handle.js';
import { completion, forgetCompletion, watchLabel } from './label.js';
import { textLayer } from './text-layout.js';
const running = new WeakMap();
/** Reveals the text of a Label without splitting its layout or accessibility element. */
export function animateText(target, options = {}) {
    const config = {
        by: options.by ?? 'letter',
        duration: options.duration ?? 400,
        stagger: options.stagger ?? 35,
        delay: options.delay ?? 0,
        y: options.y ?? 12,
    };
    if (config.by !== 'letter' && config.by !== 'word')
        throw new TypeError(process.env.NODE_ENV !== 'production' ? 'Text grouping must be letter or word.' : joltErrorCode("JAQELOA"));
    for (const key of ['duration', 'stagger', 'delay']) {
        if (!Number.isFinite(config[key]) || config[key] < 0)
            throw new RangeError(process.env.NODE_ENV !== 'production' ? `Text ${key} must be a nonnegative finite number.` : joltErrorCode("JQNVVYD"));
    }
    if (!Number.isFinite(config.y))
        throw new RangeError(process.env.NODE_ENV !== 'production' ? 'Text y must be finite.' : joltErrorCode("JW5U3ES"));
    const view = toView(target);
    if (!(view instanceof Label))
        throw new TypeError(process.env.NODE_ENV !== 'production' ? 'Expected a NativeScript Label.' : joltErrorCode("JQIJEKE"));
    running.get(view)?.stop();
    return new TextAnimation(view, config);
}
class TextAnimation {
    view;
    options;
    finished;
    resolve;
    settled = false;
    held = false;
    queued = false;
    native;
    reveal;
    unwatch;
    bounds;
    layer;
    originalText = null;
    originalAttributed = null;
    accessibility = null;
    temporaryAccessibility;
    delegate;
    observer;
    constructor(view, options) {
        this.view = view;
        this.options = options;
        this.finished = new Promise((resolve) => {
            this.resolve = resolve;
        });
        if (isIOS)
            stopIOSColorText(view);
        running.set(view, this);
        if (!isIOS && !isAndroid) {
            this.end(false);
            return;
        }
        if (options.duration === 0 || reducedMotion()) {
            this.end(true);
            return;
        }
        view.on('loaded', this.schedule);
        view.on('layoutChanged', this.layoutChanged);
        view.on('unloaded', this.stop);
        this.unwatch = watchLabel(view, this.changed);
        this.schedule();
    }
    then(onfulfilled, onrejected) {
        return this.finished.then(onfulfilled, onrejected);
    }
    /** Cancels the entrance and restores the full text. */
    stop = () => this.end(false);
    get paused() {
        return this.held;
    }
    pause() {
        if (this.settled || this.held)
            return;
        this.held = true;
        this.reveal?.pause();
        if (this.layer)
            holdLayer(this.layer);
    }
    play() {
        if (this.settled || !this.held)
            return;
        this.held = false;
        this.reveal?.resume();
        if (this.layer)
            releaseLayer(this.layer);
    }
    changed = () => this.end(false, true);
    motionChanged = () => {
        if (reducedMotion())
            this.end(true);
    };
    layoutChanged = () => {
        if (isAndroid) {
            if (!this.reveal)
                this.schedule();
            else if (this.view.nativeViewProtected !== this.native)
                this.stop();
            return;
        }
        const native = this.view.nativeViewProtected;
        const a = this.bounds;
        const b = native?.bounds;
        if (this.layer &&
            (native !== this.native ||
                !native?.window ||
                !b ||
                !a ||
                a.origin.x !== b.origin.x ||
                a.origin.y !== b.origin.y ||
                a.size.width !== b.size.width ||
                a.size.height !== b.size.height))
            return this.stop();
        this.schedule();
    };
    schedule = () => {
        if (this.settled || this.queued)
            return;
        this.queued = true;
        void Promise.resolve().then(() => {
            this.queued = false;
            if (this.settled || this.layer || this.reveal || !this.view.isLoaded)
                return;
            try {
                this.start();
            }
            catch {
                this.end(false);
            }
        });
    };
    start() {
        if (this.options.duration === 0 || reducedMotion())
            return this.end(true);
        if (this.view.visibility !== 'visible')
            return this.end(false);
        if (isAndroid)
            return this.startAndroid();
        const native = this.view.nativeViewProtected;
        if (!(native instanceof UILabel) || !native.window)
            return;
        if (native.bounds.size.width <= 0 || native.bounds.size.height <= 0)
            return;
        const prepared = textLayer(native, this.options.by);
        if (!prepared)
            return this.end(false);
        if (!prepared.layer?.sublayers?.count)
            return this.end(true);
        const slowdown = 1 / timeScale();
        const duration = this.options.duration * slowdown;
        const stagger = this.options.stagger * slowdown;
        const delay = this.options.delay * slowdown;
        if (!Number.isFinite(delay + duration + (prepared.layer.sublayers.count - 1) * stagger))
            return this.end(false);
        this.native = native;
        this.bounds = native.bounds;
        this.layer = prepared.layer;
        this.originalText = native.text;
        this.originalAttributed = native.attributedText;
        this.accessibility = native.accessibilityLabel;
        this.temporaryAccessibility = this.accessibility ?? prepared.text;
        const { y } = this.options;
        const start = CACurrentMediaTime();
        CATransaction.begin();
        CATransaction.setDisableActions(true);
        try {
            native.text = '';
            native.accessibilityLabel = this.temporaryAccessibility;
            native.layer.addSublayer(this.layer);
            const pieces = this.layer.sublayers;
            for (let i = 0; i < pieces.count; i++) {
                const piece = pieces.objectAtIndex(i);
                const fade = CABasicAnimation.animationWithKeyPath('opacity');
                fade.fromValue = 0;
                fade.toValue = 1;
                const move = CABasicAnimation.animationWithKeyPath('transform.translation.y');
                move.fromValue = y;
                move.toValue = 0;
                fade.duration = move.duration = duration / 1000;
                const group = CAAnimationGroup.new();
                group.animations = NSArray.arrayWithArray([fade, move]);
                group.duration = duration / 1000;
                group.beginTime = start + (delay + i * stagger) / 1000;
                group.fillMode = kCAFillModeBackwards;
                group.timingFunction = CAMediaTimingFunction.functionWithName(kCAMediaTimingFunctionEaseOut);
                if (i === pieces.count - 1)
                    this.delegate = group.delegate = completion((finished) => this.end(finished));
                piece.addAnimationForKey(group, 'jolt:text');
            }
            if (this.held)
                holdLayer(this.layer);
            this.observer = Application.ios.addNotificationObserver(UIAccessibilityReduceMotionStatusDidChangeNotification, this.motionChanged);
        }
        finally {
            CATransaction.commit();
        }
    }
    startAndroid() {
        const native = this.view.nativeViewProtected;
        if (!(native instanceof android.widget.TextView))
            return this.end(false);
        const { by, duration, stagger, delay, y } = this.options;
        let reveal;
        try {
            reveal = new org.rafaelaugusto.jolt.TextReveal(native, by === 'word', Math.round(duration), Math.round(stagger), Math.round(delay), y * layout.getDisplayDensity(), new org.rafaelaugusto.jolt.TextReveal.Callback({
                onEnd: (finished) => {
                    if (this.reveal !== reveal)
                        return;
                    this.reveal = undefined;
                    this.end(finished);
                },
            }));
        }
        catch {
            // A JS-only update cannot install the native plugin. Keep the label as it is.
            return this.end(false);
        }
        if (!reveal.isSupported())
            return this.end(false);
        this.native = native;
        this.reveal = reveal;
        reveal.start();
        if (this.held)
            this.reveal?.pause();
    }
    end(finished, refresh = false) {
        if (this.settled)
            return;
        this.settled = true;
        const { view, layer } = this;
        const native = this.native;
        const reveal = this.reveal;
        this.reveal = undefined;
        reveal?.cancel();
        view.off('loaded', this.schedule);
        view.off('layoutChanged', this.layoutChanged);
        view.off('unloaded', this.stop);
        this.unwatch?.();
        if (running.get(view) === this)
            running.delete(view);
        if (this.observer)
            Application.ios.removeNotificationObserver(this.observer, UIAccessibilityReduceMotionStatusDidChangeNotification);
        if (this.delegate)
            forgetCompletion(this.delegate);
        if (native && layer) {
            CATransaction.begin();
            CATransaction.setDisableActions(true);
            try {
                // Restore only the native text we suppressed; app changes win.
                if (!native.text && !native.attributedText?.length) {
                    if (refresh && view.nativeViewProtected === native) {
                        const property = view.formattedText ? formattedTextProperty : textProperty;
                        view[property.setNative](view.formattedText ?? view.text);
                    }
                    else if (this.originalAttributed)
                        native.attributedText = this.originalAttributed;
                    else
                        native.text = this.originalText;
                }
                if (native.accessibilityLabel === this.temporaryAccessibility)
                    native.accessibilityLabel = this.accessibility;
                layer.removeFromSuperlayer();
                const pieces = layer.sublayers;
                if (pieces)
                    for (let i = 0; i < pieces.count; i++)
                        pieces.objectAtIndex(i).removeAnimationForKey('jolt:text');
            }
            finally {
                CATransaction.commit();
            }
        }
        this.native = this.layer = this.delegate = this.observer = undefined;
        this.originalAttributed = null;
        this.resolve(finished);
    }
}
import { errorCode as joltErrorCode } from './core/error-code.js'
//# sourceMappingURL=text.js.map