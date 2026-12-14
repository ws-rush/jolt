import { type StaggerInput } from '../core/stagger.js';
import { type LayoutExit } from '../core/layout-exit.js';
import type { DesktopAnimation, DesktopMotion, DesktopTransition, DesktopValues } from './finite.js';
export interface DesktopRect {
    x: number;
    y: number;
    width: number;
    height: number;
}
export interface DesktopScrollSource {
    /** Visible content in points (AppKit) or device-independent pixels (Windows). */
    viewport(): DesktopRect;
    frame(target: object): DesktopRect;
    subscribe(listener: () => void): () => void;
}
export declare function group(animations: readonly DesktopAnimation[]): {
    finished: Promise<boolean>;
    readonly paused: boolean;
    pause: () => void;
    suspend: () => void;
    play: () => void;
    resume: () => void;
    cancel: () => void;
    stop: () => void;
};
type RegionTiming = DesktopTransition & {
    stagger?: StaggerInput;
};
export declare function stagger(owners: readonly DesktopMotion[], values: DesktopValues, options?: RegionTiming): {
    finished: Promise<boolean>;
    readonly paused: boolean;
    pause: () => void;
    suspend: () => void;
    play: () => void;
    resume: () => void;
    cancel: () => void;
    stop: () => void;
};
/** Each cue starts at an absolute offset in milliseconds on its owner's native clock. */
export declare function sequence(cues: readonly {
    owner: DesktopMotion;
    at: number;
    values: DesktopValues;
    transition?: DesktopTransition;
}[]): {
    finished: Promise<boolean>;
    readonly paused: boolean;
    pause: () => void;
    suspend: () => void;
    play: () => void;
    resume: () => void;
    cancel: () => void;
    stop: () => void;
};
export declare function viewportEnter(source: DesktopScrollSource, owners: readonly DesktopMotion[], values: DesktopValues, options?: {
    once?: boolean;
    amount?: number | 'some' | 'all';
    margin?: number | Partial<Record<'top' | 'bottom' | 'left' | 'right', number>>;
    transition?: RegionTiming;
}): {
    refresh: () => void;
    dispose: () => void;
};
export declare function scrollValue(source: DesktopScrollSource, axis?: 'x' | 'y'): {
    get: () => number;
    subscribe(listener: (value: number) => void): () => void;
};
export declare function scrollLinked(source: DesktopScrollSource, owner: DesktopMotion, keyframes: DesktopValues, options: {
    range: readonly [number, number];
    axis?: 'x' | 'y';
}): () => void;
/** Capture before the host changes layout, then play after it measures the new frames.
 * Keep removed views attached until onExit receives their owners. */
export declare function animateLayout(owners: readonly DesktopMotion[], measure: (target: object) => DesktopRect): (next: readonly DesktopMotion[], options?: {
    enter?: DesktopValues;
    exit?: LayoutExit;
    onExit?: (owner: DesktopMotion) => void;
    transition?: DesktopTransition;
}) => {
    finished: Promise<boolean>;
    readonly paused: boolean;
    pause: () => void;
    suspend: () => void;
    play: () => void;
    resume: () => void;
    cancel: () => void;
    stop: () => void;
};
export interface DesktopPointerSource {
    /** Normalized coordinates in [-1,1] from the centre; null when the pointer leaves. */
    subscribe(listener: (point: {
        x: number;
        y: number;
    } | null) => void): () => void;
}
export declare function pointerFollow(source: DesktopPointerSource, owner: DesktopMotion, options?: {
    x?: number;
    y?: number;
    transition?: DesktopTransition;
}): () => void;
export {};
//# sourceMappingURL=region.d.ts.map