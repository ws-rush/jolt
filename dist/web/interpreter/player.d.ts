import type { CurveDescription, MotionDescription } from '../../core/description.js';
import { type Frame, type Segment } from './curve.js';
export declare const transforms: readonly ["x", "y", "rotate", "rotateY", "rotateX", "scaleX", "scaleY"];
export declare const isTransform: (property: string) => boolean;
export declare const groupOf: (property: string) => string;
export declare const cssValue: (property: string, value: Frame) => string;
export declare const cssName: (property: string) => string;
export interface Run {
    origin: number;
    /** Run time while paused. */
    held?: number;
    length: number;
    /** Run time when every spring looks done. */
    arrival: number;
    arrived: boolean;
    arrive?: () => void;
    lives: Set<Live>;
    interrupted: boolean;
    settled: boolean;
    timer?: ReturnType<typeof setTimeout>;
    done(completed: boolean): void;
}
export interface Live {
    run: Run;
    surface: Surface;
    property: string;
    /** A private contribution composed over the base channel. */
    layer?: string;
    segment: Segment;
    curve: CurveDescription;
}
export interface Channel {
    property: string;
    layer?: string;
    lives: Live[];
    rest: Frame;
    /** A bound value, read at each write instead of the rest. */
    source?: Source;
}
export interface Source {
    get(): Frame;
    getVelocity(): number;
}
export interface Surface {
    element: HTMLElement;
    channels: Map<string, Channel>;
    animations: Map<string, Animation>;
    baseline: string;
    /** Inline values from before the first write, by CSS name. */
    original: Map<string, string>;
}
export interface PlayOptions {
    curves?: Readonly<Record<string, CurveDescription>>;
    delay?: number;
    slowdown?: number;
    /** Transforms jump to their final values. */
    reduced?: boolean;
    layer?: string;
}
export type Player = ReturnType<typeof createPlayer>;
type Bound = (surface: Surface, group: string, depth: boolean, moving: boolean) => void;
/** Unbind a channel that playback or `stop()` takes, holding its value. */
type Taken = (surface: Surface, channel: Channel) => void;
export type Internals = [
    surfaceOf: (element: HTMLElement) => Surface,
    channelOf: (surface: Surface, property: string, layer?: string) => Channel,
    composed: (surface: Surface, property: string, time: number, value?: Frame) => Frame,
    css: (surface: Surface, group: string, time: number, depth: boolean) => string,
    pose: (surface: Surface, value: (property: string) => Frame, depth: boolean) => string,
    write: (surface: Surface, group: string, value: string) => void,
    render: (surface: Surface, group: string) => void,
    halt: (lives: readonly Live[]) => void
];
export declare function createPlayer(document: Document): {
    /**
     * Let bound values into the player. `install` receives its internals and returns
     * how to write a group with a bound channel, and what to do when playback or
     * `stop()` takes one.
     */
    extend(install: (internals: Internals) => [Bound, Taken]): void;
    now: () => number;
    surfaces: Map<HTMLElement, Surface>;
    play: (elements: readonly HTMLElement[], motion: MotionDescription, options: PlayOptions, done: (completed: boolean) => void) => Run;
    pause: (run: Run) => void;
    resume: (run: Run) => void;
    seek: (run: Run, time: number) => void;
    stop: (run: Run, properties?: readonly string[]) => void;
    stopElement: (element: HTMLElement, properties?: readonly string[]) => void;
    release: (element: HTMLElement, silent?: boolean) => void;
    valueAt: (surface: Surface, property: string, time: number, layer?: string) => {
        value: Frame;
        speed: number;
    };
    runTime: (run: Run, time: number) => number;
    settle: (run: Run) => void;
};
export {};
//# sourceMappingURL=player.d.ts.map