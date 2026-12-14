import { registerGestureEndpoints } from './core/gesture-relations.js';
import { Application, Image, isIOS } from '@nativescript/core';
import { stop, toView } from './animate.js';
import { reducedMotion } from './config.js';
import { ownImage } from './image-owner.js';
import { createZoomDriver } from './zoom-native.js';
/** Makes an Image interactive without per-frame JS. Owns its transforms until disposed. */
export function zoomable(target, options = {}) {
    const image = toView(target);
    if (!(image instanceof Image))
        throw new TypeError(process.env.NODE_ENV !== 'production' ? 'zoomable() expects a NativeScript Image.' : joltErrorCode("JVYN9J9"));
    if (!options || typeof options !== 'object')
        throw new TypeError(process.env.NODE_ENV !== 'production' ? 'Zoom options must be an object.' : joltErrorCode("JTDXK3U"));
    const viewport = options.viewport
        ? toView(options.viewport)
        : image.parent;
    if (!viewport)
        throw new TypeError(process.env.NODE_ENV !== 'production' ? 'A zoom viewport is required before the image has a parent.' : joltErrorCode("JZRGBZA"));
    const scale = options.scale ?? [1, 5];
    if (!Array.isArray(scale) ||
        scale.length !== 2 ||
        !scale.every(Number.isFinite) ||
        scale[0] < 1 ||
        scale[1] < scale[0])
        throw new RangeError(process.env.NODE_ENV !== 'production' ? 'Zoom scale must be [minimum, maximum], with 1 <= minimum <= maximum.' : joltErrorCode("J9FMO4N"));
    const doubleTap = options.doubleTap ?? 2.5;
    if (!Number.isFinite(doubleTap) || doubleTap < 1)
        throw new RangeError(process.env.NODE_ENV !== 'production' ? 'Double-tap zoom must be a finite number >= 1.' : joltErrorCode("J35EYEI"));
    if (options.dismiss !== undefined &&
        options.dismiss !== false &&
        options.dismiss !== 'vertical')
        throw new TypeError(process.env.NODE_ENV !== 'production' ? "Dismiss must be 'vertical' or false." : joltErrorCode("JOZTB2R"));
    for (const callback of [options.onDismiss, options.onSettled, options.onError])
        if (callback !== undefined && typeof callback !== 'function')
            throw new TypeError(process.env.NODE_ENV !== 'production' ? 'Zoom callbacks must be functions.' : joltErrorCode("J9F4MNH"));
    const backdrop = options.backdrop ? toView(options.backdrop) : undefined;
    const chrome = options.chrome ? toView(options.chrome) : undefined;
    if (backdrop === image ||
        chrome === image ||
        backdrop === viewport ||
        chrome === viewport)
        throw new TypeError(process.env.NODE_ENV !== 'production' ? 'Dismissal backdrop/chrome must be separate from the image and viewport.' : joltErrorCode("JITYOE1"));
    if (image.parent && image.parent !== viewport)
        throw new TypeError(process.env.NODE_ENV !== 'production' ? 'The zoom viewport must be the image’s direct parent.' : joltErrorCode("JIPVG3I"));
    if (image.rotate ||
        image.rotateX ||
        image.rotateY ||
        image.scaleX <= 0 ||
        image.scaleY <= 0)
        throw new TypeError(process.env.NODE_ENV !== 'production' ? 'Zoom supports positive axis-aligned image transforms; rotate an ancestor instead.' : joltErrorCode("JP10EZD"));
    return new Photo(image, viewport, { ...options, doubleTap, scale, backdrop, chrome });
}
class Photo {
    image;
    viewport;
    options;
    failure;
    suspended = false;
    driver;
    stopped = false;
    queued = false;
    releaseOwnership = () => { };
    generation = 0;
    reduceObserver;
    latest;
    constructor(image, viewport, options) {
        this.image = image;
        this.viewport = viewport;
        this.options = options;
        this.latest = { x: 0, y: 0, scale: options.scale[0], progress: 0, pending: false };
        registerGestureEndpoints(this, (kind) => {
            if (!this.driver?.endpoint)
                throw new TypeError(process.env.NODE_ENV !== 'production' ? 'The photo must be ready before declaring gesture relationships.' : joltErrorCode("JMO9SYX"));
            return this.driver.endpoint(kind);
        });
        this.releaseOwnership = ownImage(image, this.dispose);
        stop(image, ['x', 'y', 'scaleX', 'scaleY']);
        for (const view of [image, viewport]) {
            view.on('loaded', this.schedule);
            view.on('layoutChanged', this.schedule);
            view.on('unloaded', this.dispose);
        }
        image.on('imageSourceChange', this.sourceChanged);
        image.on('stretchChange', this.sourceChanged);
        Application.on(Application.suspendEvent, this.suspend);
        Application.on(Application.resumeEvent, this.resume);
        if (isIOS)
            this.reduceObserver = Application.ios.addNotificationObserver(UIAccessibilityReduceMotionStatusDidChangeNotification, this.preferences);
        this.schedule();
    }
    get ready() {
        return !!this.driver;
    }
    get error() {
        return this.failure;
    }
    get state() {
        return { ...(this.driver?.state ?? this.latest) };
    }
    get nativeController() {
        return this.driver?.native;
    }
    zoomTo(value, focus, animated = true) {
        if (!Number.isFinite(value) ||
            value < this.options.scale[0] ||
            value > this.options.scale[1])
            throw new RangeError(process.env.NODE_ENV !== 'production' ? 'Zoom must be within the configured scale range.' : joltErrorCode("J794G07"));
        if (focus && (!Number.isFinite(focus.x) || !Number.isFinite(focus.y)))
            throw new RangeError(process.env.NODE_ENV !== 'production' ? 'Zoom focus must be finite.' : joltErrorCode("J794TRZ"));
        if (this.stopped)
            return;
        const size = this.viewport.getActualSize();
        this.driver?.zoom(value, focus?.x ?? size.width / 2, focus?.y ?? size.height / 2, animated);
    }
    reset(animated = true) {
        this.generation++;
        this.driver?.reset(animated);
    }
    requestDismiss() {
        this.driver?.requestDismiss();
    }
    cancelDismiss() {
        this.reset(true);
    }
    dispose = () => {
        if (this.stopped)
            return;
        this.stopped = true;
        this.generation++;
        this.latest = {
            x: 0,
            y: 0,
            scale: this.options.scale[0],
            progress: 0,
            pending: false,
        };
        this.driver?.stop();
        this.driver = undefined;
        this.releaseOwnership();
        for (const view of [this.image, this.viewport]) {
            view.off('loaded', this.schedule);
            view.off('layoutChanged', this.schedule);
            view.off('unloaded', this.dispose);
        }
        this.image.off('imageSourceChange', this.sourceChanged);
        this.image.off('stretchChange', this.sourceChanged);
        Application.off(Application.suspendEvent, this.suspend);
        Application.off(Application.resumeEvent, this.resume);
        if (this.reduceObserver)
            Application.ios.removeNotificationObserver(this.reduceObserver, UIAccessibilityReduceMotionStatusDidChangeNotification);
        this.reduceObserver = undefined;
    };
    dismissed = (x, y, scale, velocity, progress) => {
        if (this.stopped)
            return;
        const generation = ++this.generation;
        const valid = () => !this.stopped && generation === this.generation;
        const dismissal = {
            state: { x, y, scale, progress, pending: true },
            velocity,
            cancel: () => {
                if (!valid())
                    return false;
                this.cancelDismiss();
                return true;
            },
            complete: () => {
                if (!valid())
                    return false;
                this.dispose();
                return true;
            },
        };
        if (this.options.onDismiss)
            this.options.onDismiss(dismissal);
        else
            dismissal.cancel();
    };
    settled = (x, y, scale) => {
        if (this.stopped)
            return;
        this.generation++;
        this.latest = { x, y, scale, progress: 0, pending: false };
        this.options.onSettled?.({ ...this.latest });
    };
    sourceChanged = () => {
        this.generation++;
        this.driver?.stop();
        this.driver = undefined;
        this.schedule();
    };
    suspend = () => {
        this.suspended = true;
        this.generation++;
        this.driver?.setActive(false);
    };
    resume = () => {
        this.suspended = false;
        this.preferences();
        this.driver?.setActive(true);
        this.schedule();
    };
    preferences = () => this.driver?.setReduced(reducedMotion());
    schedule = () => {
        if (this.stopped || this.queued)
            return;
        this.queued = true;
        void Promise.resolve()
            .then(() => {
            this.queued = false;
            if (this.stopped ||
                this.suspended ||
                !this.image.isLoaded ||
                !this.viewport.isLoaded)
                return;
            if (this.driver) {
                this.driver.layout();
                return;
            }
            if (this.image.parent !== this.viewport)
                throw new TypeError(process.env.NODE_ENV !== 'production' ? 'Zoom viewport must remain the direct image parent.' : joltErrorCode("JQJ4SWY"));
            const size = this.viewport.getActualSize();
            const imageSize = this.image.getActualSize(), source = this.image.imageSource;
            if (size.width <= 0 ||
                size.height <= 0 ||
                imageSize.width <= 0 ||
                imageSize.height <= 0 ||
                !source ||
                !Number.isFinite(source.width) ||
                !Number.isFinite(source.height) ||
                source.width <= 0 ||
                source.height <= 0)
                return;
            if (isIOS && typeof JoltPhotoZoom === 'undefined')
                throw new Error(process.env.NODE_ENV !== 'production' ? 'Rebuild the native app to install Jolt photo gestures.' : joltErrorCode("JA821HU"));
            this.driver = createZoomDriver(this.image, this.viewport, {
                minimum: this.options.scale[0],
                maximum: this.options.scale[1],
                doubleTap: this.options.doubleTap,
                dismiss: this.options.dismiss === 'vertical',
                reduced: reducedMotion(),
                backdrop: this.options.backdrop,
                chrome: this.options.chrome,
            }, this.dismissed, this.settled);
        })
            .catch((error) => {
            if (this.stopped)
                return;
            this.failure = error instanceof Error ? error : new Error(String(error));
            this.dispose();
            this.options.onError?.(this.failure);
        });
    };
}
import { errorCode as joltErrorCode } from './core/error-code.js'
//# sourceMappingURL=zoomable.js.map