import { type FrameRatePolicy } from './frame-rate.js';
export interface JoltConfig {
    /** Playback speed for every engine animation. `0.2` plays everything five times slower. */
    timeScale?: number;
    /**
     * When transforms, paths, decorations and decay jump to their end instead of animating.
     * `user` follows the platform setting. Opacity and colors still animate.
     */
    reducedMotion?: 'user' | 'always' | 'never';
    /**
     * The frame rate native animations ask for. `maximum` asks every animation for the
     * screen's top rate. `motion` picks it from each animation's speed and size: fast or
     * large moves keep the maximum, slow loops and fades ask for 60 or 30 Hz.
     * iOS 15+ and Android 15+; browsers have no frame-rate request.
     */
    frameRate?: FrameRatePolicy;
}
/**
 * Global settings, applied to animations that start after the call.
 *
 * ```ts
 * configure({ timeScale: 0.2 }) // tune a spring in slow motion
 * configure({ reducedMotion: 'always' }) // check the reduced layout
 * configure({ frameRate: 'motion' }) // slow loops and fades ask for 60 or 30 Hz
 * ```
 */
export declare function configure(options: JoltConfig): void;
export declare function timeScale(): number;
/** Whether motion is reduced right now. `user` asks the platform each time. */
export declare function reducedMotion(): boolean;
/**
 * Calls back with the new value whenever `reducedMotion()` changes, from `configure()`
 * or the platform setting. Returns a cleanup function.
 *
 * ```ts
 * const off = onReducedMotion((reduced) => (illustration.visibility = reduced ? 'visible' : 'collapse'))
 * ```
 */
export declare function onReducedMotion(callback: (reduced: boolean) => void): () => void;
//# sourceMappingURL=config.d.ts.map