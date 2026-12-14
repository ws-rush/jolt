import { ImageSource } from '@nativescript/core';
import type { Animation } from './engine.js';
import { type DerivedValue } from './motion-value.js';
import type { Target } from './types.js';
export type ImageEffectName = 'ripple' | 'distortion' | 'dissolve' | 'liquid-mask';
export type ImageEffectParameter = 'progress' | 'amplitude' | 'radius' | 'originX' | 'originY';
/** Centers/sizes are normalized to the target; radii use its shorter side. */
export interface LiquidCirclePose {
    x: number;
    y: number;
    radius: number;
}
export interface LiquidMaskPose extends LiquidCirclePose {
    width: number;
    height: number;
}
export type LiquidMaskShape = {
    kind: 'circle';
    from: LiquidCirclePose;
    to: LiquidCirclePose;
} | {
    kind: 'rectangle';
    from: LiquidMaskPose;
    to: LiquidMaskPose;
};
export interface LiquidMaskOptions {
    shapes: readonly LiquidMaskShape[];
    /** Smooth-union distance in DIPs. */ blend?: number;
}
/** Local, unprotected video. iOS only. The Image remains the poster/fallback. */
export interface ImageEffectVideo {
    src: string;
    loop?: boolean;
    paused?: boolean;
}
export interface ImageEffectScroll {
    range: readonly [number, number];
    output?: readonly [number, number];
    axis?: 'x' | 'y';
}
export interface ImageEffectOptions {
    mask?: LiquidMaskOptions;
    video?: ImageEffectVideo;
    /** Origin in target-local DIPs; defaults to the center. */
    origin?: {
        x: number;
        y: number;
    };
    /** Maximum displacement in DIPs, 0..64. Defaults to 8. */
    amplitude?: number;
    /** Influence radius in DIPs, greater than zero. Defaults to 96. */
    radius?: number;
    /** Milliseconds for a finite effect (or drag release). Defaults to 650. */
    duration?: number;
    /** Deterministic dissolve noise seed, 0..65535. Defaults to 1. */
    seed?: number;
    /** Loaded destination raster for dissolve. */
    to?: ImageSource;
    /** Prepare at progress zero without starting. */
    paused?: boolean;
}
export interface ImageEffectDiagnostics {
    backend: 'waiting' | 'metal' | 'agsl' | 'fallback';
    reason?: 'reduced-motion' | 'unsupported' | 'not-visible';
    /** Native setup error, when available. Intended for developer diagnostics. */
    detail?: string;
    frames: number;
    nativeParameterWrites: number;
    renderCpuMs: number;
    renderGpuMs: number;
    videoFrames: number;
    videoTime: number;
    videoStatus: string;
    resizeCount: number;
    textureBytes: number;
    peakTextureBytes: number;
    preparationMs: number;
    longestFrameMs: number;
    /** Last 512 active native draw-callback intervals, in milliseconds. Not GPU/presentation time. */
    frameIntervalsMs: readonly number[];
}
export interface ImageEffect extends Animation {
    readonly effect: ImageEffectName;
    readonly paused: boolean;
    readonly duration: number;
    /** Finite progress; distortion rejects seeking because it follows native touch input. */
    progress: number;
    readonly diagnostics: Readonly<ImageEffectDiagnostics>;
    /** Attach a numeric Jolt value; mapping and spring writes stay native. */
    bind(parameter: ImageEffectParameter, value: DerivedValue): () => void;
    /** Observe native scroll offsets directly (no ScrollView JS scroll callback). */
    bindScroll(parameter: ImageEffectParameter, scroll: Target, options: ImageEffectScroll): () => void;
    set(parameter: ImageEffectParameter, value: number): void;
    /** Replace/remove the iOS local video without replacing the effect. */
    setVideo(source: ImageEffectVideo | null): void;
    pauseVideo(): void;
    playVideo(): void;
    pause(): void;
    play(): void;
    /** Reverse a finite effect from its current pixels. Terminal handles remain terminal. */
    reverse(): void;
    /** Complete immediately at the current direction's endpoint. */
    finish(): void;
}
/** Optional native image effects. Stop restores the source; dissolve completion commits its destination. */
export declare function imageEffect(target: Target, effect: ImageEffectName, options?: ImageEffectOptions): ImageEffect;
//# sourceMappingURL=image-effect.d.ts.map