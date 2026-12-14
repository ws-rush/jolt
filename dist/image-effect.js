import { Application, Image, ImageSource, ScrollView, isIOS, } from '@nativescript/core';
import { toView } from './animate.js';
import { reducedMotion, timeScale } from './config.js';
import { ownImage } from './image-owner.js';
import { createImageRenderer } from './image-effect-native.js';
import { springValue, liveValueInput } from './motion-value.js';
import { nativeLiveNode } from './live-spring-driver.js';
const names = [
    'ripple',
    'distortion',
    'dissolve',
    'liquid-mask',
];
const surfaceChanges = [
    ...['TopLeft', 'TopRight', 'BottomRight', 'BottomLeft'].map((corner) => `border${corner}RadiusChange`),
    ...['Top', 'Right', 'Bottom', 'Left'].flatMap((edge) => [
        `padding${edge}Change`,
        `border${edge}WidthChange`,
    ]),
];
/** Optional native image effects. Stop restores the source; dissolve completion commits its destination. */
export function imageEffect(target, effect, options = {}) {
    const image = toView(target);
    if (!(image instanceof Image))
        throw new TypeError(process.env.NODE_ENV !== 'production' ? 'imageEffect() expects a NativeScript Image.' : joltErrorCode("JJ63XP8"));
    if (!names.includes(effect))
        throw new TypeError(process.env.NODE_ENV !== 'production' ? `Unknown image effect: ${String(effect)}.` : joltErrorCode("JWXBHR7"));
    if (!options || typeof options !== 'object')
        throw new TypeError(process.env.NODE_ENV !== 'production' ? 'Image effect options must be an object.' : joltErrorCode("JUBHDWX"));
    const amplitude = options.amplitude ?? 8, radius = options.radius ?? 96;
    const duration = options.duration ?? 650, seed = options.seed ?? 1;
    if (!Number.isFinite(amplitude) || amplitude < 0 || amplitude > 64)
        throw new RangeError(process.env.NODE_ENV !== 'production' ? 'Image displacement must be between 0 and 64 DIPs.' : joltErrorCode("JG3A34K"));
    if (!Number.isFinite(radius) ||
        radius <= 0 ||
        !Number.isFinite(duration) ||
        duration <= 0)
        throw new RangeError(process.env.NODE_ENV !== 'production' ? 'Image radius and duration must be positive finite numbers.' : joltErrorCode("J4NI45H"));
    if (!Number.isInteger(seed) || seed < 0 || seed > 65535)
        throw new RangeError(process.env.NODE_ENV !== 'production' ? 'Image seed must be an integer between 0 and 65535.' : joltErrorCode("JU4P27Z"));
    if (options.origin &&
        (!Number.isFinite(options.origin.x) || !Number.isFinite(options.origin.y)))
        throw new RangeError(process.env.NODE_ENV !== 'production' ? 'Image origin must contain finite local coordinates.' : joltErrorCode("JM7SVNQ"));
    if (options.paused !== undefined && typeof options.paused !== 'boolean')
        throw new TypeError(process.env.NODE_ENV !== 'production' ? 'paused must be a boolean.' : joltErrorCode("JPUTMWO"));
    if (effect === 'dissolve' &&
        (!(options.to instanceof ImageSource) ||
            !Number.isFinite(options.to.width) ||
            !Number.isFinite(options.to.height) ||
            options.to.width <= 0 ||
            options.to.height <= 0))
        throw new TypeError(process.env.NODE_ENV !== 'production' ? 'Dissolve requires a loaded destination ImageSource.' : joltErrorCode("J7EADQW"));
    validateMask(effect, options.mask);
    validateVideo(effect, options.video);
    return new Effect(image, effect, {
        ...options,
        mask: options.mask
            ? {
                blend: options.mask.blend,
                shapes: options.mask.shapes.map((shape) => ({
                    ...shape,
                    from: { ...shape.from },
                    to: { ...shape.to },
                })),
            }
            : undefined,
        amplitude,
        radius,
        duration: duration / timeScale(),
        seed,
    });
}
const parameters = [
    'progress',
    'amplitude',
    'radius',
    'originX',
    'originY',
];
function parameterValue(parameter, value) {
    if (!parameters.includes(parameter))
        throw new TypeError(process.env.NODE_ENV !== 'production' ? 'Unknown image shader parameter.' : joltErrorCode("JPFKM2K"));
    if (!Number.isFinite(value) ||
        (parameter === 'progress' && (value < 0 || value > 1)) ||
        (parameter === 'amplitude' && (value < 0 || value > 64)) ||
        (parameter === 'radius' && value <= 0))
        throw new RangeError(process.env.NODE_ENV !== 'production' ? 'Invalid image shader parameter value.' : joltErrorCode("JXGCTX6"));
}
function validateVideo(effect, video) {
    if (video == null)
        return;
    if (!isIOS)
        throw new TypeError(process.env.NODE_ENV !== 'production' ? 'Video image textures currently require iOS.' : joltErrorCode("J3QG9ZF"));
    if (effect === 'dissolve')
        throw new TypeError(process.env.NODE_ENV !== 'production' ? 'Video textures do not support dissolve destinations.' : joltErrorCode("J80DP1Z"));
    if (typeof video !== 'object' ||
        typeof video.src !== 'string' ||
        !video.src.startsWith('/') ||
        (video.loop !== undefined && typeof video.loop !== 'boolean') ||
        (video.paused !== undefined && typeof video.paused !== 'boolean'))
        throw new TypeError(process.env.NODE_ENV !== 'production' ? 'Video requires an absolute local file path and boolean playback options.' : joltErrorCode("J2HVY98"));
}
function validateMask(effect, mask) {
    if (effect !== 'liquid-mask' && mask !== undefined)
        throw new TypeError(process.env.NODE_ENV !== 'production' ? 'Mask shapes require liquid-mask.' : joltErrorCode("J1MC6DT"));
    if (effect !== 'liquid-mask')
        return;
    if (!mask ||
        !Array.isArray(mask.shapes) ||
        mask.shapes.length < 1 ||
        mask.shapes.length > 8)
        throw new RangeError(process.env.NODE_ENV !== 'production' ? 'A liquid mask needs 1..8 shapes.' : joltErrorCode("JUM6Z3I"));
    if (!Number.isFinite(mask.blend ?? 16) ||
        (mask.blend ?? 16) < 0 ||
        (mask.blend ?? 16) > 128)
        throw new RangeError(process.env.NODE_ENV !== 'production' ? 'Mask blend must be 0..128 DIPs.' : joltErrorCode("J5GT2SH"));
    for (const shape of mask.shapes) {
        if (!shape || !['circle', 'rectangle'].includes(shape.kind))
            throw new TypeError(process.env.NODE_ENV !== 'production' ? 'Unknown liquid mask shape.' : joltErrorCode("J71LIKI"));
        for (const pose of [shape.from, shape.to]) {
            if (!pose ||
                !['x', 'y', 'radius'].every((key) => Number.isFinite(pose[key])) ||
                Math.abs(pose.x) > 4 ||
                Math.abs(pose.y) > 4 ||
                (shape.kind === 'rectangle' &&
                    (!Number.isFinite(pose.width) ||
                        !Number.isFinite(pose.height) ||
                        pose.width <= 0 ||
                        pose.width > 4 ||
                        pose.height <= 0 ||
                        pose.height > 4)) ||
                pose.radius < 0 ||
                pose.radius > 2 ||
                (shape.kind === 'circle' && pose.radius === 0))
                throw new RangeError(process.env.NODE_ENV !== 'production' ? 'Mask poses need finite normalized centers, positive sizes and valid radii.' : joltErrorCode("JDZA8DI"));
        }
    }
}
class Effect {
    image;
    effect;
    options;
    finished;
    resolve;
    renderer;
    releaseOwnership = () => { };
    terminal = false;
    queued = false;
    committing = false;
    userPaused;
    suspended = false;
    position = 0;
    direction = 1;
    dimensions = '';
    surfaceDirty = false;
    bindings = new Map();
    pendingParameters = new Map();
    video = null;
    stats = {
        backend: 'waiting',
        frames: 0,
        nativeParameterWrites: 0,
        renderCpuMs: 0,
        renderGpuMs: 0,
        videoFrames: 0,
        videoTime: 0,
        videoStatus: 'none',
        resizeCount: 0,
        textureBytes: 0,
        peakTextureBytes: 0,
        preparationMs: 0,
        longestFrameMs: 0,
        frameIntervalsMs: [],
    };
    reduceObserver;
    constructor(image, effect, options) {
        this.image = image;
        this.effect = effect;
        this.options = options;
        this.userPaused = options.paused ?? false;
        this.video = options.video ? { ...options.video } : null;
        this.finished = new Promise((resolve) => {
            this.resolve = resolve;
        });
        this.releaseOwnership = ownImage(image, this.stop);
        for (const event of ['loaded', 'layoutChanged'])
            image.on(event, this.schedule);
        for (const event of ['imageSourceChange', 'stretchChange'])
            image.on(event, this.changed);
        image.on('unloaded', this.unloaded);
        image.style.on('visibilityChange', this.visible);
        image.style.on('tintColorChange', this.changed);
        for (const event of surfaceChanges)
            image.style.on(event, this.surfaceChanged);
        Application.on(Application.suspendEvent, this.suspend);
        Application.on(Application.resumeEvent, this.resume);
        if (isIOS)
            this.reduceObserver = Application.ios.addNotificationObserver(UIAccessibilityReduceMotionStatusDidChangeNotification, this.preferences);
        this.schedule();
    }
    then(fulfilled, rejected) {
        return this.finished.then(fulfilled, rejected);
    }
    get paused() {
        return this.userPaused;
    }
    get duration() {
        return this.effect === 'distortion' ? Infinity : this.options.duration;
    }
    get progress() {
        return this.renderer?.progress ?? this.position;
    }
    set progress(value) {
        if (this.effect === 'distortion')
            throw new TypeError(process.env.NODE_ENV !== 'production' ? 'Distortion follows touch input and cannot be scrubbed.' : joltErrorCode("J7VJSQQ"));
        if (!Number.isFinite(value) || value < 0 || value > 1)
            throw new RangeError(process.env.NODE_ENV !== 'production' ? 'Image progress must be between 0 and 1.' : joltErrorCode("JXOUFLT"));
        if (this.terminal)
            return;
        this.unbind('progress');
        this.position = value;
        this.renderer?.seek(value);
    }
    get diagnostics() {
        return {
            ...this.stats,
            ...(this.renderer
                ? {
                    frames: this.renderer.frames,
                    nativeParameterWrites: this.renderer.nativeParameterWrites,
                    videoFrames: this.renderer.videoFrames,
                    renderCpuMs: this.renderer.renderCpuMs,
                    renderGpuMs: this.renderer.renderGpuMs,
                    videoTime: this.renderer.videoTime,
                    videoStatus: this.renderer.videoStatus,
                    resizeCount: this.renderer.resizeCount,
                    peakTextureBytes: Math.max(this.stats.peakTextureBytes, this.renderer.peakTextureBytes),
                    textureBytes: this.renderer.textureBytes,
                    longestFrameMs: this.renderer.longestFrameMs,
                    frameIntervalsMs: this.renderer.frameIntervalsMs,
                }
                : {}),
        };
    }
    unbind(parameter) {
        this.bindings.get(parameter)?.detach();
        this.bindings.delete(parameter);
    }
    binding(parameter, attach, cleanup = () => { }) {
        this.unbind(parameter);
        let stop = () => { };
        const entry = {
            attach: (renderer) => {
                stop = attach(renderer);
                return stop;
            },
            detach: () => {
                stop();
                cleanup();
            },
        };
        this.bindings.set(parameter, entry);
        try {
            if (this.renderer)
                entry.attach(this.renderer);
        }
        catch (error) {
            this.unbind(parameter);
            throw error;
        }
        return () => {
            if (this.bindings.get(parameter) === entry)
                this.unbind(parameter);
        };
    }
    bind = (parameter, value) => {
        parameterValue(parameter, value.get());
        if (this.effect === 'distortion' && parameter === 'progress')
            throw new TypeError(process.env.NODE_ENV !== 'production' ? 'Distortion follows touch input.' : joltErrorCode("JVAXKON"));
        if (this.terminal)
            throw new Error(process.env.NODE_ENV !== 'production' ? 'Image effect has stopped.' : joltErrorCode("JNSDY54"));
        const follower = springValue(value, { duration: 0 });
        const input = liveValueInput(follower);
        const release = input.retain();
        return this.binding(parameter, (renderer) => renderer.bind(parameter, nativeLiveNode(input.node)), () => {
            release();
            follower.dispose();
        });
    };
    bindScroll = (parameter, target, options) => {
        const scroll = toView(target);
        if (!(scroll instanceof ScrollView))
            throw new TypeError(process.env.NODE_ENV !== 'production' ? 'Image shader scroll binding requires a ScrollView.' : joltErrorCode("JHUR24U"));
        const range = options?.range, output = options?.output ?? [0, 1];
        if (!range ||
            range.length !== 2 ||
            !range.every(Number.isFinite) ||
            range[0] === range[1] ||
            !Number.isFinite(range[1] - range[0]) ||
            output.length !== 2 ||
            !output.every(Number.isFinite) ||
            !['x', 'y'].includes(options.axis ?? 'y'))
            throw new RangeError(process.env.NODE_ENV !== 'production' ? 'Scroll binding requires finite ranges and x/y axis.' : joltErrorCode("J0QMKZC"));
        output.forEach((value) => parameterValue(parameter, value));
        if (this.effect === 'distortion' && parameter === 'progress')
            throw new TypeError(process.env.NODE_ENV !== 'production' ? 'Distortion follows touch input.' : joltErrorCode("JVAXKON"));
        if (this.terminal)
            throw new Error(process.env.NODE_ENV !== 'production' ? 'Image effect has stopped.' : joltErrorCode("JNSDY54"));
        const config = {
            range: [...range],
            output: [...output],
            axis: options.axis ?? 'y',
        };
        return this.binding(parameter, (renderer) => {
            let off = () => { };
            const attach = () => {
                off();
                off = renderer.bindScroll(parameter, scroll, config);
            };
            const detach = () => {
                off();
                off = () => { };
            };
            scroll.on('loaded', attach);
            scroll.on('unloaded', detach);
            if (scroll.isLoaded)
                attach();
            return () => {
                detach();
                scroll.off('loaded', attach);
                scroll.off('unloaded', detach);
            };
        });
    };
    set = (parameter, value) => {
        parameterValue(parameter, value);
        if (parameter === 'progress') {
            this.progress = value;
            return;
        }
        if (this.terminal)
            return;
        this.unbind(parameter);
        this.pendingParameters.set(parameter, value);
        this.renderer?.set(parameter, value);
    };
    setVideo = (source) => {
        validateVideo(this.effect, source);
        if (this.terminal)
            return;
        this.renderer?.setVideo(source);
        this.video = source ? { ...source } : null;
    };
    pauseVideo = () => {
        if (this.video)
            this.video.paused = true;
        this.renderer?.pauseVideo();
    };
    playVideo = () => {
        if (this.video)
            this.video.paused = false;
        if (!this.suspended)
            this.renderer?.playVideo();
    };
    pause = () => {
        if (this.terminal)
            return;
        this.userPaused = true;
        this.renderer?.pause();
    };
    play = () => {
        if (this.terminal)
            return;
        this.unbind('progress');
        this.userPaused = false;
        if (this.suspended)
            return;
        if (this.renderer) {
            if (this.effect === 'distortion')
                this.renderer.resume();
            else
                this.renderer.play(this.direction);
        }
        else
            this.schedule();
    };
    reverse = () => {
        if (this.effect === 'distortion')
            throw new TypeError(process.env.NODE_ENV !== 'production' ? 'Distortion has no finite playback direction.' : joltErrorCode("JSUE3AI"));
        if (this.terminal)
            return;
        this.direction = this.direction === 1 ? 0 : 1;
        this.play();
    };
    finish = () => {
        if (this.terminal)
            return;
        if (this.effect === 'distortion')
            return this.stop();
        if (this.effect === 'liquid-mask') {
            this.pause();
            this.progress = this.direction;
            return;
        }
        this.complete(true, this.direction);
    };
    stop = () => this.complete(false, this.progress);
    complete = (completed, position, preserveImage = false) => {
        if (this.terminal)
            return;
        this.terminal = true;
        this.position = position;
        this.stats = { ...this.diagnostics, textureBytes: 0 };
        for (const parameter of [...this.bindings.keys()])
            this.unbind(parameter);
        this.renderer?.stop(preserveImage);
        this.renderer = undefined;
        this.releaseOwnership();
        for (const event of ['loaded', 'layoutChanged'])
            this.image.off(event, this.schedule);
        for (const event of ['imageSourceChange', 'stretchChange'])
            this.image.off(event, this.changed);
        this.image.off('unloaded', this.unloaded);
        this.image.style.off('visibilityChange', this.visible);
        this.image.style.off('tintColorChange', this.changed);
        for (const event of surfaceChanges)
            this.image.style.off(event, this.surfaceChanged);
        Application.off(Application.suspendEvent, this.suspend);
        Application.off(Application.resumeEvent, this.resume);
        if (this.reduceObserver)
            Application.ios.removeNotificationObserver(this.reduceObserver, UIAccessibilityReduceMotionStatusDidChangeNotification);
        this.reduceObserver = undefined;
        if (completed && this.effect === 'dissolve' && position === 1) {
            this.committing = true;
            // The view may clear its ImageSource on disposal. Keep the caller's
            // destination reusable by giving the view its own wrapper.
            const destination = new ImageSource(this.options.to.getNativeSource());
            destination.rotationAngle = this.options.to.rotationAngle;
            this.image.imageSource = destination;
            this.committing = false;
        }
        this.resolve(completed);
    };
    changed = (event) => {
        if (this.committing)
            return;
        if (this.renderer)
            this.complete(false, this.progress, event?.eventName === 'imageSourceChange');
        else
            this.schedule();
    };
    surfaceChanged = () => {
        this.surfaceDirty = true;
        this.schedule();
    };
    suspend = () => {
        this.suspended = true;
        this.renderer?.pause();
        this.renderer?.suspended(true);
    };
    unloaded = () => {
        if (Application.suspended)
            return;
        this.stop();
    };
    resume = () => {
        this.suspended = false;
        this.renderer?.suspended(false);
        this.schedule();
        if (!this.userPaused && !this.bindings.has('progress'))
            this.play();
    };
    visible = () => {
        if (this.image.visibility !== 'visible')
            this.stop();
    };
    preferences = () => {
        if (reducedMotion())
            this.fallback('reduced-motion');
    };
    fallback(reason) {
        this.stats = { ...this.stats, backend: 'fallback', reason };
        // Reduced/unsupported rendering still performs a requested content change.
        if (this.effect === 'dissolve' && this.direction === 1) {
            this.complete(true, 1);
        }
        else
            this.complete(false, 0);
    }
    schedule = () => {
        if (this.queued || this.terminal)
            return;
        this.queued = true;
        void Promise.resolve().then(() => {
            this.queued = false;
            if (this.terminal || this.suspended || !this.image.isLoaded)
                return;
            if (reducedMotion())
                return this.fallback('reduced-motion');
            if (this.image.visibility !== 'visible')
                return this.fallback('not-visible');
            const { width, height } = this.image.getActualSize();
            if (width <= 0 || height <= 0)
                return;
            const dimensions = `${width}:${height}`;
            if (this.renderer) {
                if (this.dimensions !== dimensions || this.surfaceDirty) {
                    try {
                        this.renderer.resize();
                        this.dimensions = dimensions;
                        this.surfaceDirty = false;
                    }
                    catch (error) {
                        this.stats.detail = String(error);
                        this.stop();
                    }
                }
                return;
            }
            if (!this.image.imageSource)
                return;
            this.dimensions = dimensions;
            const started = Date.now();
            try {
                this.renderer = createImageRenderer(this.image, {
                    ...this.options,
                    mode: names.indexOf(this.effect),
                    video: this.video ?? undefined,
                    x: this.options.origin?.x ?? width / 2,
                    y: this.options.origin?.y ?? height / 2,
                }, this.complete);
            }
            catch (error) {
                this.stats.preparationMs = Date.now() - started;
                this.stats.detail = String(error);
                return this.fallback('unsupported');
            }
            if (!this.renderer)
                return this.fallback('unsupported');
            this.stats.backend = this.renderer.backend;
            this.stats.preparationMs = Date.now() - started;
            this.stats.peakTextureBytes = this.renderer.textureBytes;
            try {
                this.renderer.pause();
                if (this.position)
                    this.renderer.seek(this.position);
                for (const [parameter, value] of this.pendingParameters)
                    this.renderer.set(parameter, value);
                for (const entry of this.bindings.values())
                    entry.attach(this.renderer);
                if (!this.userPaused && !this.suspended && !this.bindings.has('progress'))
                    this.play();
            }
            catch (error) {
                this.stats.detail = String(error);
                this.fallback('unsupported');
            }
        });
    };
}
import { errorCode as joltErrorCode } from './core/error-code.js'
//# sourceMappingURL=image-effect.js.map