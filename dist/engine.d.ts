export { arrivalOf, arrivalTimingOf, setArrival, setArrivalTiming, type ArrivalTiming, } from './core/arrival.js';
import { type PlaybackAnimation } from './playback.js';
import { type View } from '@nativescript/core';
import type { HapticOptions } from './haptics.js';
import { type Property } from './properties.js';
import { type Track } from './track.js';
import type { ResolvedTransition } from './transition.js';
import type { PreparedPath } from './path.js';
export type { Animation } from './core/playback.js';
export interface Plan {
    property: Property;
    /** `null` stands for the value the property has when the animation starts. */
    keyframes: readonly (number | null)[];
    transition: ResolvedTransition;
    relative?: boolean;
    path?: PreparedPath;
    /** A track that is already sampled, like a motion value mapped onto a property. */
    track?: () => Track;
    /** A named layer composed with the property's base instead of replacing it. */
    layer?: string;
}
interface Entry {
    readonly track: Track;
    /** The property, or the property and its layer. */
    readonly key: string;
    readonly layer?: string;
    readonly startedAt: number;
    readonly owner: ViewAnimation;
    handle: unknown;
    done: boolean;
    finished: boolean;
    generation: number;
    token: symbol;
    completedValue?: number;
}
export declare class ViewAnimation implements PlaybackAnimation {
    readonly view: View;
    private readonly haptic?;
    private held;
    readonly finished: Promise<boolean>;
    private resolve;
    private readonly entries;
    private pending;
    private complete;
    private settled;
    private cancelWait;
    private arrive;
    private cancelArrival;
    private haptics;
    private clock;
    private _paused;
    private controlled;
    private pendingProgress;
    private total;
    private started;
    private arrival;
    private arrived;
    private idleListener;
    private readyListener;
    private readonly endless;
    private readonly timingListeners;
    private readonly playbackChanged;
    private timingChanged;
    get paused(): boolean;
    get duration(): number;
    get currentTime(): number;
    get ready(): boolean;
    get idle(): boolean;
    get progress(): number;
    set progress(value: number);
    onIdle(callback: () => void): void;
    onReady(callback: () => void): void;
    releaseGroup(): void;
    pause(): void;
    play(): void;
    seekTime(time: number): void;
    elapsed(entry: Entry, now: number): number;
    private time;
    private controlTracks;
    private scheduleArrival;
    private becameIdle;
    private playEntry;
    /** Moves a natively playing entry into its property's mix, without restarting it. */
    rehome(entry: Entry): void;
    private unloaded;
    constructor(view: View, plans: readonly Plan[], haptic?: HapticOptions | undefined, held?: boolean);
    then<A = boolean, B = never>(onfulfilled?: ((finished: boolean) => A | PromiseLike<A>) | null, onrejected?: ((reason: unknown) => B | PromiseLike<B>) | null): Promise<A | B>;
    stop(): void;
    ended(finished: boolean): void;
    private start;
    private waitForLoad;
    private settle;
}
/** Current native presentation when available, otherwise the active curve or model. */
export declare function currentValue(view: View, property: Property): number;
/** Internal property ownership marker; layout cleanup must preserve newer animations. */
export declare function propertyRevision(view: View, property: Property): symbol | undefined;
/** Internal read-only diagnostics. No observers or frame hooks are installed. */
export declare function inspectViewMotion(view: View): {
    owner: ViewAnimation;
    handle: unknown;
    key: string;
    property: Property;
    layer: string | undefined;
    track: Track;
    elapsed: number;
    paused: boolean;
}[];
/** Sample an existing owner at layout time, without stealing an animation started meanwhile. */
export declare function captureValue(view: View, property: Property): () => number | undefined;
/** Stops whatever is animating these properties of the view, or all of them, layers included. */
export declare function stopView(view: View, properties?: readonly Property[]): void;
/** Stops the regular animations of these properties and leaves their layers running. */
export declare function stopBase(view: View, properties: readonly Property[]): void;
/** Stops one layer and takes away what it adds, also after it finished. */
export declare function stopLayer(view: View, layer: string, properties?: readonly Property[]): void;
/** Writes a property's base value, under its layers when it has any. */
export declare function setBase(view: View, property: Property, value: number): void;
/** A property's base value, without what its layers add. */
export declare function baseValue(view: View, property: Property): number;
//# sourceMappingURL=engine.d.ts.map