import { type ScalarOperations } from './core/scalar.js';
import { Color, type View } from '@nativescript/core';
import { type LiveEdge } from './live-paint.js';
import { type ColorValue } from './color.js';
import { type SpringParams } from './spring.js';
import { type LiveInput, type LiveMapping, type LiveNode } from './live-spring-driver.js';
import { ViewAnimation, type Animation, type Plan } from './engine.js';
import { type Property } from './properties.js';
import { type Track } from './track.js';
import { type SpringName, type Transition } from './transition.js';
import type { KeyframeProperty, Target } from './types.js';
import { type PlaybackAnimation } from './playback.js';
import { type ValuePart } from './value-track.js';
import { ValueObservers, type SubscribeOptions, type ValueListener } from './value-observers.js';
export interface MapOptions {
    /** Hold the first and last outputs outside the input range. Defaults to `true`. */
    clamp?: boolean;
}
/** Named motion value layers add scalar offsets before derived mappings. */
export type ValueAnimationOptions = Transition & {
    layer?: string;
};
declare const motionValueBrand: unique symbol;
/** A number derived from a motion value, ready to bind to a view. */
export interface DerivedValue extends ScalarOperations<DerivedValue> {
    getVelocity(): number;
    readonly disposed: boolean;
    dispose(): void;
    /** The value now, while it animates too. */
    get(): number;
    /** Observe changes in JavaScript on the native frame clock. Unsubscribe when finished. */
    subscribe(listener: ValueListener<number>, options?: SubscribeOptions): () => void;
    /** Maps through ascending or descending input ranges, like React Native's `interpolate`. */
    to(input: readonly number[], output: readonly number[], options?: MapOptions): DerivedValue;
    to(input: readonly number[], output: readonly ColorValue[]): DerivedColor;
}
/** A color derived from a motion value, for `backgroundColor`, `borderColor` or `color`. */
export interface DerivedColor {
    get(): Color;
    /** Observe mapped color changes in JavaScript on the native frame clock. */
    subscribe(listener: ValueListener<Color>, options?: SubscribeOptions): () => void;
}
/** A number that animates natively and drives every view property bound to it. */
export interface MotionValue extends DerivedValue {
    readonly [motionValueBrand]: true;
}
type ColorKey = 'backgroundColor' | 'borderColor' | 'color';
export type Bindings = {
    [K in Exclude<KeyframeProperty, ColorKey>]?: DerivedValue;
} & {
    [K in ColorKey]?: DerivedColor;
} & {
    [K in LiveEdge]?: DerivedValue;
};
interface Binding {
    readonly view: View;
    readonly property: Property;
    readonly root: Root;
    readonly source?: Derived;
    readonly read: (value: number) => number;
    animation?: ViewAnimation;
    cleanup?: () => void;
    sync(): void;
}
interface Derived extends ScalarOperations<DerivedValue> {
}
declare class Derived {
    private readonly source;
    readonly read: (value: number) => number;
    readonly color: boolean;
    readonly mappings: readonly LiveMapping[];
    private disposedMapping;
    private frozenMapping;
    private releases;
    private readonly endings;
    get disposed(): boolean;
    onDispose(callback: () => void): () => void;
    dispose(): void;
    protected finishDerived(): void;
    getVelocity(): number;
    constructor(source: Root | undefined, read: (value: number) => number, color: boolean, mappings?: readonly LiveMapping[]);
    get depth(): number;
    get root(): Root;
    get(): number | Color;
    subscribe(listener: ValueListener<number | Color>, options?: SubscribeOptions): () => void;
    to(input: readonly number[], output: readonly (number | ColorValue)[], options?: MapOptions): Derived;
}
declare class Root extends Derived {
    private observations;
    readonly observationListeners: Set<() => void>;
    get observed(): boolean;
    protected observationDemandChanged(): void;
    retainObservation(): () => void;
    private consumers;
    readonly demandListeners: Set<(active: boolean) => void>;
    get demanded(): boolean;
    retainConsumer(): () => void;
    protected demandChanged(): void;
    readonly bindings: Set<Binding>;
    readonly listeners: Set<() => void>;
    readonly observers: ValueObservers;
    private readonly rests;
    private readonly runs;
    private presentation;
    private presented;
    private cancelPresentation;
    private composer;
    private composition;
    constructor(initial: number);
    raw(time?: number): number;
    rawVelocity(): number;
    snapshot(): {
        rest: number;
        parts: ValuePart[];
    };
    dispose(): void;
    /** Drag input owns only the base; bounds and snap points stay in base units. */
    base(): number;
    private part;
    private runTime;
    /** Internal development snapshot; reading it installs no observers. */
    inspect(): {
        velocity: number;
        resources: number;
    };
    private channelVelocity;
    animate(target: number | readonly (number | null)[], transition?: ValueAnimationOptions | SpringName): PlaybackAnimation;
    /** Plays a track sampled in the value's own units, such as a drag release. */
    playTrack(track: Track): PlaybackAnimation;
    private settleAt;
    private start;
    set(value: number): void;
    setBase(value: number): void;
    stopBase(): void;
    stop(layer?: string): void;
    private stopChannel;
    private sync;
    /** Every run as a native input on its own clock; rests and paused runs stand still. */
    inputs(now: number): {
        rest: number;
        inputs: LiveInput[];
    };
    /** The native composer a binding joins while this value would otherwise roll windows. */
    composerNode(): LiveNode | undefined;
    /** Drops the composer once no binding needs it or the composition stops rolling. */
    settle(): void;
    /** Sampled at once for tracks, on demand while bindings sit on the composer. */
    private present;
    protected changed(): void;
    /** The plan that plays this value's run, mapped, on one bound property. */
    plan(binding: Binding): Plan;
    /** Capture the current native presentation clock, even if a later command replaces it. */
    captureTime(): () => number;
    elapsed(): number;
    get paused(): boolean;
    get running(): boolean;
    private halt;
}
export interface SpringValueOptions extends SpringParams {
    /** Initial follower position. Defaults to the source's current value. */
    initial?: number;
    /** Absolute source units. Defaults to 0.001. */
    restDelta?: number;
    /** Source units per second. Defaults to 0.01. */
    restSpeed?: number;
}
/** A retained native follower. Settling does not dispose its source subscription. */
export interface SpringValue extends DerivedValue {
    readonly disposed: boolean;
    readonly moving: boolean;
    readonly paused: boolean;
    /** Hold position and velocity while retaining the current source target. */
    pause(): void;
    /** Resume from the held state toward the current source. */
    play(): void;
    /** Hold the current position with zero velocity until `play()`. */
    stop(): void;
    /** Settle immediately at the source's current value. A held follower stays held. */
    jump(): void;
    /** Current velocity in source units per second. */
    getVelocity(): number;
    dispose(): void;
}
/** Follow changing targets without rebuilding sampled animation tracks. Dispose with the owning scope. */
export declare function springValue(source: DerivedValue, options?: SpringValueOptions): SpringValue;
/** Internal boundary notification for values driven directly by native input. */
export declare function liveValueInput(value: DerivedValue): {
    node: LiveNode;
    retain: () => () => void;
    changed: () => void;
    active(value: boolean): void;
    demand(listener: (active: boolean) => void): () => void;
};
/**
 * A number that animates natively and drives the view properties bound to it.
 *
 * ```ts
 * const progress = motionValue(0)
 * bind(sheet, { y: progress.to([0, 1], [600, 0]) })
 * animate(progress, 1, 'snappy')
 * ```
 */
export declare function motionValue(initial?: number): MotionValue;
export declare function isMotionValue(target: unknown): target is MotionValue;
export declare function asRoot(value: MotionValue): Root;
/**
 * Lets motion values drive a view's properties. The view takes their current values
 * at once and follows every change on the same native clock. Returns a cleanup function.
 *
 * ```ts
 * const release = bind(backdrop, { opacity: progress.to([0, 1], [0, 0.4]) })
 * ```
 */
export declare function bind(target: Target | readonly Target[], bindings: Bindings): () => void;
/** A read-only value on an existing finite animation's clock. No second animation or timer. */
export declare function playbackProgress(animation: Animation): DerivedValue;
/** Internal compound-binding bridge. One raw snapshot per root keeps sibling mappings coherent. */
export declare function valueSource(source: DerivedValue | DerivedColor, color: boolean): {
    identity: Root;
    read: ((value: number) => number) | ((value: number) => number);
    snapshot(): {
        track: Track;
        elapsed: number;
        time: () => number;
        running: boolean;
        value: number;
    };
    subscribe(listener: () => void): () => void;
};
/** Treat values as opaque identities in declarative option comparisons. */
export declare function isDerived(value: unknown): value is DerivedValue | DerivedColor;
/** Internal native-adapter bridge. Mappings are sampled at boundaries, never per frame. */
export declare function valuePlayback(source: DerivedValue): {
    snapshot(): {
        track: Track;
        elapsed: number;
        paused: boolean;
        running: boolean;
        value: number;
    };
    subscribe(listener: () => void): () => void;
};
/** A regular animation on a bound property takes it over; the value keeps its other bindings. */
export declare function detachBindings(view: View, properties: readonly Property[]): void;
interface InspectedSource {
    identity: object;
    kind: string;
    value: number;
    mappings: readonly LiveMapping[];
    input?: InspectedSource;
}
/** Read existing binding topology without subscribing or constructing new tracks. */
export declare function inspectViewBindings(view: View): {
    property: Property;
    source: InspectedSource;
    value: number;
}[];
/** Scroll offsets in DIPs/points. iOS includes the adjusted leading inset; bounce stays negative. */
export interface ScrollValue extends DerivedValue {
    readonly ref: (scrollView: Target | null) => void;
    readonly execution: 'native' | 'javascript';
    refresh(): void;
}
export interface ScrollValueOptions {
    axis?: 'x' | 'y';
    /** auto uses rebuilt native classes; javascript preserves the observable ScrollView fallback. */
    execution?: 'auto' | 'native' | 'javascript';
    /** Required on Android virtualized lists: fixed row height; horizontal CollectionView uses item stride. */
    rowHeight?: number;
}
/** Development audit; counts Jolt callbacks, not events emitted independently by NativeScript Core. */
export declare function inspectScrollValue(value: ScrollValue, profile?: boolean): {
    offset: number;
    updates: number;
    callbacks: number;
    minimum?: number;
    maximum?: number;
    producerMs?: number[];
} | undefined;
export declare function scrollValue(scrollView?: Target | null, options?: ScrollValueOptions): ScrollValue;
export {};
//# sourceMappingURL=motion-value.d.ts.map