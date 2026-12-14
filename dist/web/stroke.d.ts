import { type CompilationSettings, type Track } from '../core/track.js';
import { type WebValueAnimationOptions } from './value-playback.js';
import { type Point } from './curve.js';
import type { SpringName, DistributiveOmit } from './types.js';
import type { WebAnimation } from './public.js';
export interface WebPathOptions {
    progress?: number;
}
export type WebPathTransition = DistributiveOmit<WebValueAnimationOptions, 'layer'>;
export interface WebPathDrawing {
    readonly disposed: boolean;
    readonly paused: boolean;
    animate(progress: number | readonly (number | null)[], transition?: WebPathTransition | SpringName): WebAnimation;
    set(progress: number): void;
    snapshot(): {
        progress: number;
        velocity: number;
        length: number;
        playing: boolean;
    };
    /** Re-measure authored geometry without restarting the normalized playback clock. */
    refresh(): void;
    pause(): void;
    play(): void;
    stop(): void;
    dispose(): void;
}
export interface StrokeHost {
    document: Document;
    now(): number;
    settings(): CompilationSettings;
    maxKeyframes: number;
    after(ms: number, callback: () => void): () => void;
    remember(animation: WebAnimation): void;
    preference(callback: () => void): () => void;
    forget(): void;
    assert(): void;
}
type Realm = Window & typeof globalThis;
interface Geometry {
    length: number;
    units: number;
}
export declare class StrokeSurface implements WebPathDrawing {
    readonly target: SVGGeometryElement;
    readonly host: StrokeHost;
    readonly view: Realm;
    private geometry;
    private initial;
    private written;
    private opacity;
    private position;
    private active?;
    private held;
    private ended;
    private mutation;
    private resize;
    private offPreference;
    constructor(target: SVGGeometryElement, options: WebPathOptions, host: StrokeHost, previous?: StrokeSurface);
    get disposed(): boolean;
    get paused(): boolean;
    private assert;
    snapshot(): {
        progress: number;
        velocity: number;
        length: number;
        playing: boolean;
    };
    animate(input: number | readonly (number | null)[], transition?: WebPathTransition | SpringName): WebAnimation;
    set(progress: number): void;
    pause(): void;
    play(): void;
    stop(): void;
    refresh(): void;
    private autoRefresh;
    frames(points: readonly Point[], duration: number, geometry: Geometry): Keyframe[];
    write(progress: number): void;
    settled(run: StrokeRun, progress: number, write: boolean): void;
    dispose(): void;
    private destroy;
}
declare class StrokeRun implements WebAnimation {
    private surface;
    private track;
    private points;
    readonly duration: number;
    readonly finished: Promise<boolean>;
    readonly ready: Promise<void>;
    private resolve;
    private readyResolve;
    private arrive;
    private effect;
    private end;
    private completed;
    private held;
    private playing;
    private pending;
    private arrived;
    private cancelArrival?;
    private notify;
    constructor(surface: StrokeSurface, track: Track, points: Point[], geometry: Geometry, paused: boolean);
    start(): void;
    private time;
    position(): number;
    velocity(): number;
    get paused(): boolean;
    get progress(): number;
    set progress(value: number);
    pause(): void;
    play(): void;
    stop(): void;
    then<A = boolean, B = never>(resolve?: ((value: boolean) => A | PromiseLike<A>) | null, reject?: ((reason: unknown) => B | PromiseLike<B>) | null): Promise<A | B>;
    refresh(geometry: Geometry): void;
    private arrival;
    finish(completed: boolean, write?: boolean): void;
}
export {};
//# sourceMappingURL=stroke.d.ts.map