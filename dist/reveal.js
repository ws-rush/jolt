import { Application, Utils, isAndroid, isIOS } from '@nativescript/core';
import { layout } from '@nativescript/core/utils/layout-helper';
import { toView } from './animate.js';
import { resolveEasing } from './easing.js';
import { onReducedMotion, reducedMotion } from './config.js';
import { timingCurves } from './core/easing.js';
import { revealDefinition } from './core/loading.js';
const running = new WeakMap();
const callbacks = new WeakMap();
const ease = resolveEasing(revealDefinition.ease);
const key = 'jolt:reveal';
let Delegate;
/** Reveals a view through an expanding circle, then removes the temporary clip. */
export function reveal(target, options = {}) {
    return start(target, true, options.from, options.duration ?? revealDefinition.duration);
}
/** Contracts a view to a point, then sets visibility to 'hidden' without collapsing layout. */
export function conceal(target, options = {}) {
    return start(target, false, options.to, options.duration ?? revealDefinition.duration);
}
function start(target, opening, point, duration) {
    if (!Number.isFinite(duration) || duration < 0)
        throw new RangeError(process.env.NODE_ENV !== 'production' ? 'Reveal duration must be a nonnegative finite number.' : joltErrorCode("JOV8J9L"));
    if (point !== undefined &&
        (!point || !Number.isFinite(point.x) || !Number.isFinite(point.y)))
        throw new TypeError(process.env.NODE_ENV !== 'production' ? 'Reveal origin must have finite x and y coordinates.' : joltErrorCode("JK5OH5N"));
    const view = toView(target);
    const previous = running.get(view);
    const snapshot = previous?.snapshot();
    const original = previous?.originalVisibility ?? view.visibility;
    previous?.stop();
    if (isAndroid)
        return new AndroidCircularAnimation(view, opening, point && { ...point }, duration, original, snapshot);
    return new CircularAnimation(view, opening, point && { ...point }, duration, original, snapshot);
}
function animatorScale() {
    if (android.os.Build.VERSION.SDK_INT >= 30)
        return android.animation.ValueAnimator.getDurationScale();
    const { Global } = android.provider.Settings;
    return Global.getFloat(Utils.android.getApplicationContext().getContentResolver(), Global.ANIMATOR_DURATION_SCALE, 1);
}
function sameBounds(a, b) {
    return (a.origin.x === b.origin.x &&
        a.origin.y === b.origin.y &&
        a.size.width === b.size.width &&
        a.size.height === b.size.height);
}
function path(circle) {
    // Keep the same oval topology even at the closed endpoint.
    const radius = Math.max(0.01, circle.radius);
    return UIBezierPath.bezierPathWithOvalInRect(CGRectMake(circle.x - radius, circle.y - radius, radius * 2, radius * 2)).CGPath;
}
function completion(callback) {
    if (!Delegate) {
        Delegate = NSObject.extend({
            animationDidStopFinished(_animation, finished) {
                callbacks.get(this)?.(finished);
            },
        }, { protocols: [CAAnimationDelegate], name: 'JoltCircularRevealDelegate' });
    }
    const delegate = Delegate.new();
    callbacks.set(delegate, callback);
    return delegate;
}
class CircularAnimation {
    view;
    opening;
    point;
    duration;
    originalVisibility;
    inherited;
    finished;
    resolve;
    settled = false;
    queued = false;
    changingVisibility = false;
    waitingForLoad;
    native;
    bounds;
    wrapper;
    shape;
    originalMask = null;
    savedMask = null;
    delegate;
    observer;
    from;
    to;
    startedAt = 0;
    constructor(view, opening, point, duration, originalVisibility, inherited) {
        this.view = view;
        this.opening = opening;
        this.point = point;
        this.duration = duration;
        this.originalVisibility = originalVisibility;
        this.inherited = inherited;
        this.finished = new Promise((resolve) => {
            this.resolve = resolve;
        });
        this.waitingForLoad = !view.isLoaded;
        running.set(view, this);
        if (!isIOS) {
            this.end(false);
            return;
        }
        view.on('loaded', this.loaded);
        view.on('layoutChanged', this.layoutChanged);
        view.on('unloaded', this.stop);
        view.style.on('backgroundInternalChange', this.stop);
        view.style.on('visibilityChange', this.visibilityChanged);
        if (opening && view.visibility === 'collapse')
            this.visibility('hidden');
        this.schedule();
    }
    then(onfulfilled, onrejected) {
        return this.finished.then(onfulfilled, onrejected);
    }
    /** Cancels and restores visibility from before the interrupted reveal/conceal chain. */
    stop = () => this.end(false);
    snapshot() {
        if (!this.shape || !this.native || !this.bounds || !this.from || !this.to)
            return;
        const presented = this.shape.presentationLayer();
        let circle;
        if (presented?.path) {
            const box = CGPathGetBoundingBox(presented.path);
            circle = {
                x: box.origin.x + box.size.width / 2,
                y: box.origin.y + box.size.height / 2,
                radius: box.size.width / 2,
            };
        }
        else {
            const progress = ease(Math.max(0, Math.min(1, ((CACurrentMediaTime() - this.startedAt) * 1000) / this.duration)));
            const lerp = (a, b) => a + (b - a) * progress;
            circle = {
                x: lerp(this.from.x, this.to.x),
                y: lerp(this.from.y, this.to.y),
                radius: lerp(this.from.radius, this.to.radius),
            };
        }
        return { circle, native: this.native, bounds: this.bounds };
    }
    visibility(value) {
        this.changingVisibility = true;
        try {
            this.view.visibility = value;
        }
        finally {
            this.changingVisibility = false;
        }
    }
    visibilityChanged = () => {
        if (!this.changingVisibility)
            this.end(false, true);
    };
    loaded = () => {
        this.waitingForLoad = false;
        this.schedule();
    };
    layoutChanged = () => {
        if (this.shape) {
            const native = this.view.nativeViewProtected;
            if (native !== this.native ||
                !native?.window ||
                !sameBounds(native.layer.bounds, this.bounds)) {
                this.stop();
                return;
            }
        }
        this.schedule();
    };
    schedule = () => {
        if (this.settled || this.queued)
            return;
        this.queued = true;
        void Promise.resolve().then(() => {
            this.queued = false;
            if (this.settled)
                return;
            try {
                this.update();
            }
            catch (error) {
                this.stop();
                throw error;
            }
        });
    };
    motionChanged = () => {
        if (reducedMotion())
            this.end(true);
    };
    update() {
        if (!this.opening && !this.inherited && this.view.visibility !== 'visible')
            return this.end(true, true);
        if (this.duration === 0 || reducedMotion())
            return this.end(true);
        if (this.waitingForLoad || !this.view.isLoaded)
            return;
        const native = this.view.nativeViewProtected;
        if (this.shape) {
            if (native !== this.native || native?.layer.mask !== this.wrapper)
                this.stop();
            return;
        }
        if (!native?.window)
            return;
        const bounds = native.layer.bounds;
        if (bounds.size.width <= 0 || bounds.size.height <= 0)
            return;
        const inherited = this.inherited?.native === native && sameBounds(this.inherited.bounds, bounds)
            ? this.inherited.circle
            : undefined;
        const x = this.point
            ? bounds.origin.x + this.point.x
            : (inherited?.x ?? bounds.origin.x + bounds.size.width / 2);
        const y = this.point
            ? bounds.origin.y + this.point.y
            : (inherited?.y ?? bounds.origin.y + bounds.size.height / 2);
        const radius = Math.hypot(Math.max(Math.abs(x - bounds.origin.x), Math.abs(x - bounds.origin.x - bounds.size.width)), Math.max(Math.abs(y - bounds.origin.y), Math.abs(y - bounds.origin.y - bounds.size.height))) + 1;
        this.from = inherited ?? { x, y, radius: this.opening ? 0 : radius };
        this.to = { x, y, radius: this.opening ? radius : 0 };
        this.native = native;
        this.bounds = bounds;
        this.originalMask = native.layer.mask;
        this.savedMask =
            native.maskType != null ? (native.originalMask ?? null) : this.originalMask;
        CATransaction.begin();
        CATransaction.setDisableActions(true);
        try {
            // A plain container prevents Core from mistaking our circle for its own clip path.
            const wrapper = (this.wrapper = CALayer.new());
            const shape = (this.shape = CAShapeLayer.new());
            wrapper.name = key;
            for (const layer of [wrapper, shape]) {
                layer.bounds = bounds;
                layer.position = CGPointMake(bounds.origin.x + bounds.size.width / 2, bounds.origin.y + bounds.size.height / 2);
            }
            shape.fillColor = UIColor.blackColor.CGColor;
            shape.path = path(this.to);
            wrapper.addSublayer(shape);
            // Same coordinate space as the original host, including bounds origins.
            native.layer.mask = null;
            wrapper.mask = this.originalMask;
            native.layer.mask = wrapper;
            const animation = CABasicAnimation.animationWithKeyPath('path');
            animation.fromValue = path(this.from);
            animation.toValue = shape.path;
            animation.duration = this.duration / 1000;
            animation.timingFunction = CAMediaTimingFunction.functionWithName(kCAMediaTimingFunctionEaseInEaseOut);
            this.delegate = animation.delegate = completion((finished) => this.end(finished));
            this.startedAt = CACurrentMediaTime();
            shape.addAnimationForKey(animation, key);
            this.observer = Application.ios.addNotificationObserver(UIAccessibilityReduceMotionStatusDidChangeNotification, this.motionChanged);
            this.visibility('visible');
        }
        finally {
            CATransaction.commit();
        }
    }
    end(finished, keepVisibility = false) {
        if (this.settled)
            return;
        this.settled = true;
        const { view, native, wrapper, shape } = this;
        view.off('loaded', this.loaded);
        view.off('layoutChanged', this.layoutChanged);
        view.off('unloaded', this.stop);
        view.style.off('backgroundInternalChange', this.stop);
        view.style.off('visibilityChange', this.visibilityChanged);
        if (running.get(view) === this)
            running.delete(view);
        if (this.observer)
            Application.ios.removeNotificationObserver(this.observer, UIAccessibilityReduceMotionStatusDidChangeNotification);
        if (this.delegate)
            callbacks.delete(this.delegate);
        if (native && wrapper) {
            CATransaction.begin();
            CATransaction.setDisableActions(true);
            try {
                // Hide before removing a closed mask so conceal never flashes its content.
                if (!keepVisibility)
                    this.visibility(finished ? (this.opening ? 'visible' : 'hidden') : this.originalVisibility);
                shape?.removeAnimationForKey(key);
                wrapper.mask = null;
                if (native.layer.mask === wrapper)
                    native.layer.mask = this.originalMask;
                // Core can save the temporary mask while installing a new clip/border mask.
                if (native.originalMask === wrapper)
                    native.originalMask = this.savedMask;
            }
            finally {
                CATransaction.commit();
            }
        }
        else if (isIOS && !keepVisibility) {
            this.visibility(finished ? (this.opening ? 'visible' : 'hidden') : this.originalVisibility);
        }
        this.native = this.wrapper = this.shape = this.delegate = this.observer = undefined;
        this.resolve(finished);
    }
}
class AndroidCircularAnimation {
    view;
    opening;
    point;
    duration;
    originalVisibility;
    inherited;
    finished;
    resolve;
    settled = false;
    queued = false;
    changingVisibility = false;
    waitingForLoad;
    native;
    animator;
    offMotion;
    width = 0;
    height = 0;
    from;
    to;
    startedAt = 0;
    length = 0;
    constructor(view, opening, point, duration, originalVisibility, inherited) {
        this.view = view;
        this.opening = opening;
        this.point = point;
        this.duration = duration;
        this.originalVisibility = originalVisibility;
        this.inherited = inherited;
        this.finished = new Promise((resolve) => {
            this.resolve = resolve;
        });
        this.waitingForLoad = !view.isLoaded;
        running.set(view, this);
        view.on('loaded', this.loaded);
        view.on('layoutChanged', this.layoutChanged);
        view.on('unloaded', this.stop);
        view.style.on('visibilityChange', this.visibilityChanged);
        if (opening && view.visibility === 'collapse')
            this.visibility('hidden');
        this.schedule();
    }
    then(onfulfilled, onrejected) {
        return this.finished.then(onfulfilled, onrejected);
    }
    stop = () => this.end(false);
    snapshot() {
        if (!this.animator || !this.native || !this.from || !this.to)
            return;
        const elapsed = android.os.SystemClock.uptimeMillis() - this.startedAt;
        const progress = this.length > 0 ? ease(Math.max(0, Math.min(1, elapsed / this.length))) : 1;
        return {
            circle: {
                x: this.to.x,
                y: this.to.y,
                radius: this.from.radius + (this.to.radius - this.from.radius) * progress,
            },
            native: this.native,
            width: this.width,
            height: this.height,
        };
    }
    visibility(value) {
        this.changingVisibility = true;
        try {
            this.view.visibility = value;
        }
        finally {
            this.changingVisibility = false;
        }
    }
    visibilityChanged = () => {
        if (!this.changingVisibility)
            this.end(false, true);
    };
    loaded = () => {
        this.waitingForLoad = false;
        this.schedule();
    };
    layoutChanged = () => {
        if (this.animator) {
            const native = this.view.nativeViewProtected;
            if (native !== this.native ||
                !native?.isAttachedToWindow() ||
                native.getWidth() !== this.width ||
                native.getHeight() !== this.height) {
                this.stop();
                return;
            }
        }
        this.schedule();
    };
    schedule = () => {
        if (this.settled || this.queued)
            return;
        this.queued = true;
        void Promise.resolve().then(() => {
            this.queued = false;
            if (this.settled)
                return;
            try {
                this.update();
            }
            catch (error) {
                this.stop();
                throw error;
            }
        });
    };
    update() {
        if (!this.opening && !this.inherited && this.view.visibility !== 'visible')
            return this.end(true, true);
        if (this.duration === 0 || reducedMotion())
            return this.end(true);
        if (this.waitingForLoad || !this.view.isLoaded)
            return;
        const native = this.view.nativeViewProtected;
        if (this.animator) {
            if (native !== this.native)
                this.stop();
            return;
        }
        if (!native?.isAttachedToWindow())
            return;
        const width = native.getWidth(), height = native.getHeight();
        if (width <= 0 || height <= 0)
            return;
        const inherited = this.inherited?.native === native &&
            this.inherited.width === width &&
            this.inherited.height === height
            ? this.inherited.circle
            : undefined;
        const x = Math.round(this.point ? layout.toDevicePixels(this.point.x) : (inherited?.x ?? width / 2));
        const y = Math.round(this.point ? layout.toDevicePixels(this.point.y) : (inherited?.y ?? height / 2));
        const radius = Math.hypot(Math.max(Math.abs(x), Math.abs(x - width)), Math.max(Math.abs(y), Math.abs(y - height))) + 1;
        this.from = { x, y, radius: inherited?.radius ?? (this.opening ? 0 : radius) };
        this.to = { x, y, radius: this.opening ? radius : 0 };
        this.native = native;
        this.width = width;
        this.height = height;
        const animator = android.view.ViewAnimationUtils.createCircularReveal(native, x, y, this.from.radius, this.to.radius);
        animator.setDuration(this.duration);
        const [x1, y1, x2, y2] = timingCurves.easeInOut;
        animator.setInterpolator(new android.view.animation.PathInterpolator(x1, y1, x2, y2));
        let cancelled = false;
        animator.addListener(new android.animation.Animator.AnimatorListener({
            onAnimationStart(animation) { },
            onAnimationRepeat(animation) { },
            onAnimationCancel(animation) {
                cancelled = true;
            },
            onAnimationEnd: (animation) => {
                if (this.animator === animator)
                    this.end(!cancelled);
            },
        }));
        this.animator = animator;
        this.visibility('visible');
        this.startedAt = android.os.SystemClock.uptimeMillis();
        this.length = this.duration * animatorScale();
        animator.start();
        this.offMotion = onReducedMotion((reduced) => {
            if (reduced)
                this.end(true);
        });
    }
    end(finished, keepVisibility = false) {
        if (this.settled)
            return;
        this.settled = true;
        const { view, animator } = this;
        view.off('loaded', this.loaded);
        view.off('layoutChanged', this.layoutChanged);
        view.off('unloaded', this.stop);
        view.style.off('visibilityChange', this.visibilityChanged);
        if (running.get(view) === this)
            running.delete(view);
        this.offMotion?.();
        this.offMotion = this.animator = this.native = undefined;
        if (!keepVisibility)
            this.visibility(finished ? (this.opening ? 'visible' : 'hidden') : this.originalVisibility);
        if (animator?.isRunning())
            animator.cancel();
        this.resolve(finished);
    }
}
import { errorCode as joltErrorCode } from './core/error-code.js'
//# sourceMappingURL=reveal.js.map