import { Application, Color, isAndroid, isIOS } from '@nativescript/core';
import { toView } from './animate.js';
import { onReducedMotion, reducedMotion } from './config.js';
import { androidParticles } from './driver/android-particles.js';
import { effectHandle, holdLayer, releaseLayer, } from './effect-handle.js';
import { particleNumber as number, particleSettings, } from './core/particle-settings.js';
const bursts = new WeakMap();
const emitters = new WeakMap();
const palette = ['#facc15', '#ef4444', '#3b82f6', '#22c55e', '#a855f7'];
const textures = new Map();
const radians = (degrees) => (degrees * Math.PI) / 180;
const BURST_DURATION = 200;
/** Bursts from the target's center into its window. Returns a cleanup with pause controls. */
export function confetti(target, options = {}) {
    const count = number('count', options.count ?? 80, 0, 10000);
    if (!Number.isInteger(count))
        throw new RangeError(process.env.NODE_ENV !== 'production' ? 'Particle count must be an integer.' : joltErrorCode("J3CMQKR"));
    const settings = resolve({
        colors: options.colors ?? palette,
        shape: 'rectangle',
        rate: count / (BURST_DURATION / 1000),
        duration: BURST_DURATION,
        lifetime: 2200,
        size: 8,
        velocity: 260,
        velocityRange: 100,
        angle: -90,
        spread: 100,
        gravity: 420,
        spinRange: 360,
    }, true);
    return start(target, settings, true);
}
/** Adds a native particle emitter to the target. Returns a cleanup with pause controls. */
export function particles(target, options = {}) {
    return start(target, resolve(options), false);
}
function start(target, settings, overlay) {
    const view = toView(target);
    const running = overlay ? bursts : emitters;
    running.get(view)?.();
    if (settings.rate === 0 || reducedMotion())
        return effectHandle();
    if (isAndroid)
        return effectHandle(androidParticles(view, settings, overlay, running));
    if (!isIOS)
        return effectHandle();
    return effectHandle(new Emitter(view, settings, overlay, running));
}
const resolve = (options, burst = false) => particleSettings(options, (color) => Color.isValid(color), burst);
class Emitter {
    view;
    settings;
    overlay;
    running;
    stopped = false;
    queued = false;
    layer;
    native;
    window;
    timer;
    unwatch;
    held = false;
    expires = 0;
    remaining;
    constructor(view, settings, overlay, running) {
        this.view = view;
        this.settings = settings;
        this.overlay = overlay;
        this.running = running;
        running.set(view, this.stop);
        view.on('loaded', this.schedule);
        view.on('layoutChanged', this.schedule);
        view.on('unloaded', this.stop);
        Application.on(Application.suspendEvent, this.stop);
        this.unwatch = onReducedMotion(this.motionChanged);
        this.schedule();
    }
    stop = () => {
        if (this.stopped)
            return;
        this.stopped = true;
        this.view.off('loaded', this.schedule);
        this.view.off('layoutChanged', this.schedule);
        this.view.off('unloaded', this.stop);
        Application.off(Application.suspendEvent, this.stop);
        if (this.running.get(this.view) === this.stop)
            this.running.delete(this.view);
        if (this.timer !== undefined)
            clearTimeout(this.timer);
        this.unwatch?.();
        this.layer?.removeAllAnimations();
        this.layer?.removeFromSuperlayer();
        this.layer = this.native = this.window = undefined;
        this.timer = this.unwatch = undefined;
    };
    get ended() {
        return this.stopped;
    }
    hold(held) {
        if (this.stopped || this.held === held)
            return;
        this.held = held;
        if (!this.layer)
            return;
        if (held) {
            holdLayer(this.layer);
            if (this.timer === undefined)
                return;
            clearTimeout(this.timer);
            this.timer = undefined;
            this.remaining = Math.max(0, this.expires - Date.now());
        }
        else {
            releaseLayer(this.layer);
            if (this.remaining !== undefined)
                this.expire(this.remaining);
        }
    }
    expire(after) {
        this.remaining = undefined;
        this.expires = Date.now() + after;
        this.timer = setTimeout(this.stop, after);
    }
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
    motionChanged = () => {
        if (reducedMotion())
            this.stop();
    };
    update() {
        if (!this.view.isLoaded)
            return;
        if (reducedMotion())
            return this.stop();
        const native = this.view.nativeViewProtected;
        const window = native?.window;
        if (this.layer && (!native || !window))
            return this.stop();
        if (!native || !window)
            return;
        if (this.native && (this.native !== native || this.window !== window))
            return this.stop();
        const bounds = native.layer.bounds;
        if (bounds.size.width <= 0 || bounds.size.height <= 0) {
            if (this.layer)
                this.stop();
            return;
        }
        CATransaction.begin();
        CATransaction.setDisableActions(true);
        try {
            if (!this.layer) {
                this.native = native;
                this.window = window;
                const host = this.overlay ? window.layer : native.layer;
                const layer = (this.layer = CAEmitterLayer.new());
                layer.name = this.overlay ? 'jolt:confetti' : 'jolt:particles';
                layer.frame = host.bounds;
                layer.emitterShape =
                    this.settings.source === 'center' ? kCAEmitterLayerPoint : kCAEmitterLayerLine;
                layer.emitterCells = NSArray.arrayWithArray(this.cells());
                host.addSublayer(layer);
                // Start from an empty emitter, even if its parent has been alive for hours.
                layer.beginTime = host.convertTimeFromLayer(CACurrentMediaTime(), null);
                if (this.overlay)
                    layer.emitterPosition = native.convertPointToView(CGPointMake(bounds.origin.x + bounds.size.width / 2, bounds.origin.y + bounds.size.height / 2), window);
                if (this.settings.duration !== undefined) {
                    // The render server stops emission even if JS is blocked. The timer
                    // only removes the empty layer after the last particles have expired.
                    layer.birthRate = 0;
                    const emission = CABasicAnimation.animationWithKeyPath('birthRate');
                    emission.fromValue = 1;
                    emission.toValue = 1;
                    emission.duration = this.settings.duration / 1000;
                    layer.addAnimationForKey(emission, 'jolt:emission');
                    this.expire(this.settings.duration + this.settings.lifetime + 50);
                }
                if (this.held) {
                    this.held = false;
                    this.hold(true);
                }
            }
            if (!this.overlay) {
                const layer = this.layer;
                layer.frame = bounds;
                layer.emitterSize = CGSizeMake(bounds.size.width, 0);
                layer.emitterPosition = CGPointMake(bounds.size.width / 2, this.settings.source === 'top'
                    ? 0
                    : this.settings.source === 'bottom'
                        ? bounds.size.height
                        : bounds.size.height / 2);
            }
        }
        finally {
            CATransaction.commit();
        }
    }
    cells() {
        const options = this.settings;
        const image = texture(options.shape);
        return options.colors.map((color) => {
            const cell = CAEmitterCell.emitterCell();
            cell.contents = image.CGImage;
            cell.color = new Color(color).ios.CGColor;
            cell.birthRate = options.rate / options.colors.length;
            cell.lifetime = options.lifetime / 1000;
            cell.scale = options.size / 32;
            cell.velocity = options.velocity;
            cell.velocityRange = options.velocityRange;
            // Horizontal line emitters point upward at longitude zero; point
            // emitters point right. Keep the public angle in view coordinates.
            cell.emissionLongitude = radians(options.angle + (options.source === 'center' ? 0 : 90));
            cell.emissionRange = radians(options.spread);
            cell.yAcceleration = options.gravity;
            cell.spin = radians(options.spin);
            cell.spinRange = radians(options.spinRange);
            cell.alphaSpeed = options.fadeOut ? -1 / cell.lifetime : 0;
            return cell;
        });
    }
}
function texture(shape) {
    const cached = textures.get(shape);
    if (cached)
        return cached;
    const format = UIGraphicsImageRendererFormat.defaultFormat();
    format.scale = 1;
    format.opaque = false;
    const height = shape === 'rectangle' ? 18 : 32;
    const renderer = UIGraphicsImageRenderer.alloc().initWithSizeFormat(CGSizeMake(32, height), format);
    const image = renderer.imageWithActions((context) => {
        const cg = context.CGContext;
        CGContextSetFillColorWithColor(cg, UIColor.whiteColor.CGColor);
        if (shape === 'rectangle')
            CGContextFillRect(cg, CGRectMake(0, 0, 32, height));
        else if (shape === 'circle')
            CGContextFillEllipseInRect(cg, CGRectMake(0, 0, 32, 32));
        else {
            CGContextSetStrokeColorWithColor(cg, UIColor.whiteColor.CGColor);
            CGContextSetLineWidth(cg, 3);
            CGContextStrokeEllipseInRect(cg, CGRectMake(2, 2, 28, 28));
        }
    });
    textures.set(shape, image);
    return image;
}
import { errorCode as joltErrorCode } from './core/error-code.js'
//# sourceMappingURL=particles.js.map