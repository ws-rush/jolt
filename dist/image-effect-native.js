import { isAndroid, isIOS, } from '@nativescript/core';
import { layout } from '@nativescript/core/utils/layout-helper';
export function createImageRenderer(image, settings, ended) {
    const { mode, x, y, amplitude, radius, duration, seed, to } = settings;
    if (isIOS && typeof JoltImageEffect !== 'undefined') {
        const native = JoltImageEffect.createWithViewDestinationModeOriginXOriginYAmplitudeRadiusDurationSeedListener(image.nativeViewProtected, to?.ios ?? null, mode, x, y, amplitude, radius, duration, seed, ended);
        if (!native)
            return undefined;
        try {
            if (settings.mask)
                native.configureMask(JSON.stringify(settings.mask));
            if (settings.video)
                setVideo(settings.video);
        }
        catch (error) {
            native.stop();
            throw error;
        }
        function setVideo(video) {
            if (!native.setVideoLoopPaused(video?.src ?? null, video?.loop ?? true, video?.paused ?? false))
                throw new Error(process.env.NODE_ENV !== 'production' ? 'Unable to open the local iOS video source.' : joltErrorCode("JD0H0QU"));
        }
        return {
            backend: 'metal',
            get renderCpuMs() {
                return native.renderCpuMs;
            },
            get renderGpuMs() {
                return native.renderGpuMs;
            },
            get nativeParameterWrites() {
                return native.nativeParameterWrites;
            },
            get videoFrames() {
                return native.videoFrames;
            },
            get videoTime() {
                return native.videoTime;
            },
            get videoStatus() {
                return native.videoStatus;
            },
            get resizeCount() {
                return native.resizeCount;
            },
            get peakTextureBytes() {
                return native.peakTextureBytes;
            },
            resize: () => {
                if (!native.resize())
                    throw new Error(process.env.NODE_ENV !== 'production' ? 'Image surface exceeds the native texture budget.' : joltErrorCode("JSSLGJG"));
            },
            set: (parameter, value) => native.setParameterValue(parameter, value),
            bind: (parameter, source) => {
                const binding = source.bindImageParameter(native, parameter);
                return () => binding.cancel();
            },
            bindScroll: (parameter, scroll, options) => {
                const binding = JoltImageScrollBinding.attachEffectScrollParameterConfiguration(native, scroll.nativeViewProtected, parameter, JSON.stringify(options));
                return () => binding.cancel();
            },
            setVideo,
            pauseVideo: () => native.pauseVideo(),
            playVideo: () => native.playVideo(),
            suspended: (value) => native.setSuspended(value),
            get progress() {
                return native.progress;
            },
            get frames() {
                return native.frames;
            },
            get textureBytes() {
                return native.textureBytes;
            },
            get longestFrameMs() {
                return native.longestFrame * 1000;
            },
            get frameIntervalsMs() {
                const samples = native.frameIntervalsMs;
                return Array.from({ length: samples.count }, (_, i) => samples.objectAtIndex(i));
            },
            play: (p) => native.play(p),
            pause: () => native.pause(),
            resume: () => native.resume(),
            seek: (p) => native.seek(p),
            finish: (p) => native.finish(p),
            stop: (preserveImage) => preserveImage ? native.stopPreservingImage() : native.stop(),
        };
    }
    if (isAndroid && android.os.Build.VERSION.SDK_INT >= 33) {
        const density = layout.getDisplayDensity();
        const background = image.nativeViewProtected.getBackground();
        // NativeScript draws bitmap pixels itself: ImageView.getImageMatrix() does
        // not describe its stretch, EXIF rotation or inner border clipping.
        const geometry = Array.create('float', 6);
        geometry[0] = image.imageSource?.rotationAngle ?? 0;
        geometry[1] = to?.rotationAngle ?? 0;
        const corners = ['TopLeft', 'TopRight', 'BottomRight', 'BottomLeft'];
        corners.forEach((corner, i) => {
            geometry[i + 2] = background?.[`getBorder${corner}Radius`]?.() ?? 0;
        });
        const native = new org.rafaelaugusto.jolt.ImageEffect(image.nativeViewProtected, image.imageSource?.android ?? null, to?.android ?? null, geometry, mode, x * density, y * density, amplitude * density, radius * density, duration, seed, image
            .touchListener ?? null, new org.rafaelaugusto.jolt.ImageEffect.Listener({ onEnd: ended }));
        if (!native.isSupported()) {
            const reason = native.getFailureReason();
            native.stop();
            throw new Error(reason);
        }
        if (settings.mask)
            native.configureMask(JSON.stringify(settings.mask));
        return {
            backend: 'agsl',
            renderCpuMs: 0,
            renderGpuMs: 0,
            get nativeParameterWrites() {
                return native.getNativeParameterWrites();
            },
            videoFrames: 0,
            videoTime: 0,
            videoStatus: 'none',
            get resizeCount() {
                return native.getResizeCount();
            },
            get peakTextureBytes() {
                return native.getPeakTextureBytes();
            },
            resize: () => {
                const background = image.nativeViewProtected.getBackground();
                corners.forEach((corner, i) => {
                    geometry[i + 2] = background?.[`getBorder${corner}Radius`]?.() ?? 0;
                });
                if (!native.resize(geometry))
                    throw new Error(process.env.NODE_ENV !== 'production' ? 'Image surface exceeds the native texture budget.' : joltErrorCode("JSSLGJG"));
            },
            set: (parameter, value) => native.setParameter(parameter, value),
            bind: (parameter, source) => {
                const binding = source.bindImage(native, parameter);
                return () => binding.cancel();
            },
            bindScroll: (parameter, scroll, options) => {
                const binding = new org.rafaelaugusto.jolt.ImageEffect.ScrollBinding(native, scroll.nativeViewProtected, parameter, JSON.stringify(options));
                return () => binding.cancel();
            },
            setVideo: () => {
                throw new Error(process.env.NODE_ENV !== 'production' ? 'Video textures require iOS.' : joltErrorCode("J7BTI4C"));
            },
            pauseVideo: () => { },
            playVideo: () => { },
            suspended: (value) => native.setSuspended(value),
            get progress() {
                return native.getProgress();
            },
            get frames() {
                return native.getFrames();
            },
            get textureBytes() {
                return native.getTextureBytes();
            },
            get longestFrameMs() {
                return native.getLongestFrameNanos() / 1e6;
            },
            get frameIntervalsMs() {
                const samples = native.getFrameIntervalsMs();
                return Array.from({ length: samples.length }, (_, i) => samples[i]);
            },
            play: (p) => native.play(p),
            pause: () => native.pause(),
            resume: () => native.resume(),
            seek: (p) => native.seek(p),
            finish: (p) => native.finish(p),
            stop: (preserveImage) => preserveImage ? native.stopPreservingImage() : native.stop(),
        };
    }
    return undefined;
}
import { errorCode as joltErrorCode } from './core/error-code.js'
//# sourceMappingURL=image-effect-native.js.map