import { type HapticStyle } from '../core/haptic.js';
import type { Property } from '../core/properties.js';
import { type Track } from '../core/track.js';
import { type Spring, type SpringName, type Tween } from '../core/transition.js';
declare const properties: readonly ['opacity', 'x', 'y', 'scaleX', 'scaleY', 'rotate'];
export type DesktopProperty = (typeof properties)[number];
/** A target, or keyframes where `null` stands for the presented value. */
export type DesktopKeyframes = number | readonly (number | null)[];
export type DesktopValues<Extra extends Property = never> = Partial<Record<DesktopProperty | Extra | 'scale', DesktopKeyframes>>;
export type DesktopTransition = (Tween | Spring) & {
    /** Place every property of this call at its end value without playback. */
    reducedMotion?: boolean;
};
export type DesktopOptions = DesktopTransition;
/** Fractions of the width and height from the top-left corner; `center` is `{ x: 0.5, y: 0.5 }`. */
export type DesktopOrigin = 'center' | {
    readonly x: number;
    readonly y: number;
};
export interface DesktopMotionOptions {
    /** Playback speed of tracks created afterwards. Default 1. */
    timeScale?: number;
    /** `user` follows the system setting. Default `user`. */
    reducedMotion?: 'user' | 'always' | 'never';
    /** The point scale and rotation pivot on. Default `center`. */
    origin?: DesktopOrigin;
}
export interface DesktopAnimation {
    /** True when every property reached its end, false when any was interrupted. */
    readonly finished: Promise<boolean>;
    readonly paused: boolean;
    pause(): void;
    play(): void;
    stop(): void;
    resume(): void;
    cancel(): void;
}
type Segment = Pick<Track, 'duration' | 'times' | 'values' | 'to'> & {
    loop?: boolean;
};
export interface NativeChannel {
    read(): number;
    write(value: number): void;
    /** Elapsed animation time for the current segment if the host scales its native clock. */
    elapsed?(): number;
    play(track: Segment, done: () => void): () => void;
}
/** One explicit owner per surface. Call dispose when its native window or view is removed. */
export declare function finiteMotion<T extends object, Extra extends Property = never>(target: T, channel: (property: DesktopProperty | Extra) => NativeChannel, reduced: () => boolean, options?: DesktopMotionOptions, watch?: (changed: () => void, visibility: (visible: boolean) => void) => (() => void) | void, pivot?: (origin: {
    x: number;
    y: number;
}) => void, extras?: readonly Extra[], feedback?: (style: HapticStyle, ms: number) => {
    update(held: boolean): void;
    stop(): void;
    finish(): void;
}, defaultSpeed?: () => number, hiddenTracks?: 'loops' | 'all'): {
    target: T;
    animate: {
        (property: DesktopProperty | Extra, to: number, options?: DesktopTransition | SpringName): DesktopAnimation;
        (values: DesktopValues<Extra>, transition?: DesktopTransition | SpringName): DesktopAnimation;
    };
    read(property: DesktopProperty | Extra): number;
    bind(inputs: Partial<Record<("opacity" | "rotate" | "scaleX" | "scaleY" | "x" | "y" | Extra) | 'scale', {
        get(): number;
        subscribe(cb: (value: number) => void): () => void;
    }>>): () => void;
    readonly reducedMotion: boolean;
    readonly suspended: boolean;
    configure(next: DesktopMotionOptions): void;
    holdActivity(): () => void;
    /** Hold every running track at its presented value until resume(). */
    suspend(): void;
    resume(): void;
    /** Cancel all tracks, or those of the listed properties, at their presented values. */
    stop(selected?: readonly (("opacity" | "rotate" | "scaleX" | "scaleY" | "x" | "y" | Extra) | 'scale')[]): void;
    dispose(): void;
};
export type DesktopMotion = ReturnType<typeof finiteMotion<object, never>>;
export {};
//# sourceMappingURL=finite.d.ts.map