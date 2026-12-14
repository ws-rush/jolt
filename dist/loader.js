import { Application, Color, isAndroid, isIOS } from '@nativescript/core';
import { layout } from '@nativescript/core/utils/layout-helper';
import { toView } from './animate.js';
import { reducedMotion } from './config.js';
import { loaderDefinition } from './core/loading.js';
import { androidLoop, androidLoopAvailable } from './driver/android-loading.js';
import { effectHandle, holdLayer, releaseLayer, } from './effect-handle.js';
const running = new WeakMap();
const key = 'jolt:loader';
/**
 * Adds a centered native loading indicator. Returns an idempotent cleanup
 * that can also `pause()`/`play()` and `suspend()`/`resume()` the cycle.
 * Unloading releases native resources; loading resumes until explicitly stopped.
 * Reduce Motion keeps the indicator static.
 */
export function loader(target, options = {}) {
    const settings = {
        style: options.style ?? loaderDefinition.style,
        color: options.color ?? loaderDefinition.color,
        size: options.size ?? loaderDefinition.size,
        duration: options.duration ?? loaderDefinition.duration,
    };
    if (!['dots', 'bars', 'ring'].includes(settings.style))
        throw new TypeError(process.env.NODE_ENV !== 'production' ? 'Unknown loader style.' : joltErrorCode("JQILMI1"));
    if (typeof settings.color !== 'string' || !Color.isValid(settings.color))
        throw new TypeError(process.env.NODE_ENV !== 'production' ? 'Loader color must be a valid color string.' : joltErrorCode("JMTX27K"));
    for (const name of ['size', 'duration'])
        if (!Number.isFinite(settings[name]) || settings[name] <= 0)
            throw new RangeError(process.env.NODE_ENV !== 'production' ? `Loader ${name} must be a positive finite number.` : joltErrorCode("JN1KYMY"));
    const view = toView(target);
    running.get(view)?.();
    if (isIOS)
        return effectHandle(new Loader(view, settings));
    if (!isAndroid || !androidLoopAvailable('LoaderLayer'))
        return effectHandle();
    const kind = loaderDefinition.kinds[settings.style];
    const floats = (source) => {
        const array = Array.create('float', source.length);
        source.forEach((value, i) => (array[i] = value));
        return array;
    };
    return effectHandle(androidLoop(view, running, (native) => new org.rafaelaugusto.jolt.LoaderLayer(native, settings.duration, new Color(settings.color).argb | 0, layout.toDevicePixels(settings.size), settings.style === 'ring', kind.count, kind.width, kind.height, kind.stagger, kind.property === 'scale' ? 0 : kind.property === 'scaleY' ? 1 : 2, floats(kind.values), floats(kind.times), kind.rest)));
}
class Loader {
    view;
    settings;
    stopped = false;
    held = false;
    queued = false;
    waitingForLoad;
    native;
    layer;
    item;
    animating = false;
    observer;
    constructor(view, settings) {
        this.view = view;
        this.settings = settings;
        this.waitingForLoad = !view.isLoaded;
        running.set(view, this.stop);
        view.on('loaded', this.loaded);
        view.on('layoutChanged', this.schedule);
        view.on('unloaded', this.unloaded);
        this.schedule();
    }
    stop = () => {
        if (this.stopped)
            return;
        this.stopped = true;
        this.view.off('loaded', this.loaded);
        this.view.off('layoutChanged', this.schedule);
        this.view.off('unloaded', this.unloaded);
        if (running.get(this.view) === this.stop)
            running.delete(this.view);
        this.unloaded();
    };
    get ended() {
        return this.stopped;
    }
    hold(held) {
        this.held = held;
        if (!this.layer)
            return;
        if (held)
            holdLayer(this.layer);
        else
            releaseLayer(this.layer);
    }
    loaded = () => {
        this.waitingForLoad = false;
        this.schedule();
    };
    unloaded = () => {
        this.waitingForLoad = true;
        if (this.observer) {
            Application.ios.removeNotificationObserver(this.observer, UIAccessibilityReduceMotionStatusDidChangeNotification);
            this.observer = undefined;
        }
        this.remove();
    };
    schedule = () => {
        if (this.stopped || this.queued)
            return;
        this.queued = true;
        void Promise.resolve().then(() => {
            this.queued = false;
            if (this.stopped)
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
        if (this.waitingForLoad || !this.view.isLoaded)
            return;
        const native = this.view.nativeViewProtected;
        if (!native?.window)
            return this.remove();
        const bounds = native.layer.bounds;
        const size = Math.min(this.settings.size, bounds.size.width, bounds.size.height);
        if (size <= 0)
            return this.remove();
        if (this.native && this.native !== native)
            this.remove();
        this.observer ??= Application.ios.addNotificationObserver(UIAccessibilityReduceMotionStatusDidChangeNotification, this.schedule);
        CATransaction.begin();
        CATransaction.setDisableActions(true);
        try {
            if (!this.layer) {
                this.native = native;
                this.layer = CAReplicatorLayer.new();
                this.layer.name = key;
                this.item = CALayer.new();
                this.item.backgroundColor = new Color(this.settings.color).ios.CGColor;
                this.layer.addSublayer(this.item);
                native.layer.addSublayer(this.layer);
            }
            const layer = this.layer;
            const item = this.item;
            const { style, duration } = this.settings;
            const kind = loaderDefinition.kinds[style];
            layer.bounds = CGRectMake(0, 0, size, size);
            layer.position = CGPointMake(bounds.origin.x + bounds.size.width / 2, bounds.origin.y + bounds.size.height / 2);
            layer.instanceCount = kind.count;
            layer.instanceDelay = duration / 1000 / kind.stagger;
            if (style === 'ring') {
                const diameter = size * kind.width;
                item.bounds = CGRectMake(0, 0, diameter, diameter);
                item.position = CGPointMake(size / 2, diameter / 2);
                item.cornerRadius = diameter / 2;
                layer.instanceTransform = CATransform3DMakeRotation((2 * Math.PI) / kind.count, 0, 0, 1);
            }
            else {
                const width = size * kind.width;
                const height = size * kind.height;
                item.bounds = CGRectMake(0, 0, width, height);
                item.position = CGPointMake(width / 2, size / 2);
                item.cornerRadius = width / 2;
                layer.instanceTransform = CATransform3DMakeTranslation((size - width) / (layer.instanceCount - 1), 0, 0);
            }
            const reduced = reducedMotion();
            item.opacity = kind.rest;
            if (reduced && this.animating) {
                item.removeAnimationForKey(key);
                this.animating = false;
            }
            else if (!reduced && !this.animating) {
                const animation = CAKeyframeAnimation.animationWithKeyPath(kind.property === 'opacity'
                    ? 'opacity'
                    : kind.property === 'scaleY'
                        ? 'transform.scale.y'
                        : 'transform.scale');
                animation.values = NSArray.arrayWithArray([...kind.values]);
                animation.keyTimes = NSArray.arrayWithArray([...kind.times]);
                animation.duration = duration / 1000;
                animation.repeatCount = Infinity;
                // Start one cycle in so every delayed copy is already participating.
                animation.beginTime =
                    item.convertTimeFromLayer(CACurrentMediaTime(), null) - animation.duration;
                item.addAnimationForKey(animation, key);
                this.animating = true;
            }
            if (this.held)
                holdLayer(layer);
        }
        finally {
            CATransaction.commit();
        }
    }
    remove() {
        this.item?.removeAnimationForKey(key);
        this.layer?.removeFromSuperlayer();
        this.item = this.layer = this.native = undefined;
        this.animating = false;
    }
}
import { errorCode as joltErrorCode } from './core/error-code.js'
//# sourceMappingURL=loader.js.map