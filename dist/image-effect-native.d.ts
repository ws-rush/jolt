import { type Image, type ImageSource, type ScrollView } from '@nativescript/core';
import type { ImageEffectParameter, ImageEffectScroll, ImageEffectVideo, LiquidMaskOptions } from './image-effect.js';
export interface ImageEffectSettings {
    mask?: LiquidMaskOptions;
    video?: ImageEffectVideo;
    mode: number;
    x: number;
    y: number;
    amplitude: number;
    radius: number;
    duration: number;
    seed: number;
    to?: ImageSource;
}
export interface ImageRenderer {
    readonly backend: 'metal' | 'agsl';
    readonly progress: number;
    readonly nativeParameterWrites: number;
    readonly renderCpuMs: number;
    readonly renderGpuMs: number;
    readonly videoFrames: number;
    readonly videoTime: number;
    readonly videoStatus: string;
    readonly resizeCount: number;
    readonly peakTextureBytes: number;
    readonly frames: number;
    readonly textureBytes: number;
    readonly longestFrameMs: number;
    readonly frameIntervalsMs: readonly number[];
    resize(): void;
    set(parameter: ImageEffectParameter, value: number): void;
    bind(parameter: ImageEffectParameter, source: JoltLiveSpring | org.rafaelaugusto.jolt.LiveSpring): () => void;
    bindScroll(parameter: ImageEffectParameter, scroll: ScrollView, options: ImageEffectScroll): () => void;
    setVideo(source: ImageEffectVideo | null): void;
    pauseVideo(): void;
    playVideo(): void;
    suspended(value: boolean): void;
    play(endpoint: number): void;
    pause(): void;
    resume(): void;
    seek(progress: number): void;
    finish(endpoint: number): void;
    stop(preserveImage?: boolean): void;
}
export declare function createImageRenderer(image: Image, settings: ImageEffectSettings, ended: (completed: boolean, progress: number) => void): ImageRenderer | undefined;
//# sourceMappingURL=image-effect-native.d.ts.map