import type { View } from '@nativescript/core';
import type { Driver } from '../driver/index.js';
import type { Property } from '../properties.js';
import type { Track } from '../track.js';
interface Playback {
    view: View;
    track: Track;
    started: number;
    offset: number;
    held: boolean;
    handle?: unknown;
    end: (finished?: boolean) => void;
    done: boolean;
}
/** Isolated test clock. Optional native tracks are held and sought at the exact logical time. */
export declare class ReplayClock implements Driver {
    private native?;
    private reduced;
    private time;
    private tracks;
    private timers;
    private frames;
    constructor(native?: Driver | undefined, reduced?: boolean);
    now: () => number;
    get resources(): number;
    frame(callback: () => void): () => void;
    after(ms: number, callback: () => void): () => void;
    play(view: View, track: Track, started: number, end: (finished?: boolean) => void): Playback;
    elapsed(handle: unknown): number;
    control(_view: View, handle: unknown, elapsed: number, paused: boolean): void;
    stop(_view: View, handle: unknown): void;
    private finish;
    presented(view: View, property: Property): number | undefined;
    sync(view: View, excluding?: Property): void;
    reducedMotion(): boolean;
    advanceTo(at: number): void;
    dispose(): void;
}
export {};
//# sourceMappingURL=clock.d.ts.map