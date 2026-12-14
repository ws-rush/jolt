import type { ScrollSystem } from './features/scroll.js';
import type { ValueSystem } from './value-system.js';
import type { ValuePlayer } from './value-player.js';
import type { ListChanges } from '../core/list-changes.js';
import type { WebRig } from './rig.js';
import type { MotionBehaviors } from '../core/motion-behaviors.js';
import { animationHaptics } from './haptics.js';
import type { WebInteraction } from './interaction.js';
import type { StrokeSurface } from './stroke.js';
import type { WebItemsAnimation } from './items.js';
import type { WebMotionStates } from './motion-states.js';
import { ContextTimers } from './timers.js';
import { type TimelineAnimation } from '../core/sequence.js';
import type { WebStep, WebTimelineStep } from './sequence.js';
import { type Animation as MotionAnimation } from '../core/playback.js';
import type { WebValueAnimationOptions } from './value-playback.js';
import { type WebMotionScope, type WebMotionResource } from './scope.js';
import type { WebPointerFollow } from './pointer.js';
import type { WebViewportEntrance } from './viewport.js';
import type { DiagnosticCollector, WebDiagnosticReason } from './diagnostics.js';
import type { WebSharedLayout } from './shared-layout.js';
import { type Track } from '../core/track.js';
import { type Contribution, type Rest } from './compose.js';
import { FrameScheduler, type FrameTask } from './scheduler.js';
import type { ScrollValueNode, WebScrollLink } from './scroll.js';
import type { NumericValue, MotionInputNode, WebBinding } from './value.js';
import type { ValueShare } from './value-host.js';
import { type Point } from './curve.js';
import { type Plan } from './plan.js';
import type { SizeOperation } from './size.js';
import type { LayoutOperation } from './layout.js';
import { type KeyframeProperty } from './properties.js';
import { type AnimateOptions, type Keyframes, type PlaybackAnimation, type Preset, type Property, type RuntimeOptions, type SpringName, type Values, type WebConfig } from './types.js';
type Realm = Window & typeof globalThis;
type Control = {
    time: number;
    paused: boolean;
    pending?: boolean;
};
export interface Entry {
    property: Property;
    layer?: string;
    owner: Owner;
    track: Track;
    points: Point[];
    token?: symbol;
    /** Owner time at which a running endless track needs its next cycles. */
    renew?: number;
}
export interface LiveEntry {
    layer?: string;
    property: Property;
    source: NumericValue;
    cleanup?: () => void;
}
export interface ValueEntry extends Entry {
    source: MotionInputNode;
}
export interface ValueState {
    source: MotionInputNode;
    entries: Map<string, ValueEntry>;
    rests: Map<string, number>;
    cancel(): void;
}
export interface State {
    bindings: Map<string, LiveEntry>;
    entries: Map<string, Entry>;
    rest: Map<string, Rest>;
}
export declare const clone: (state: State) => State;
export declare class Surface {
    readonly runtime: WebRuntime;
    readonly target: HTMLElement;
    state: State;
    effect?: globalThis.Animation;
    disposed: boolean;
    rebuilds: number;
    frameCount: number;
    path: 'finite' | 'scheduler' | 'scroll-timeline';
    private original;
    private written;
    private readonly paint;
    private className;
    private origin;
    private geometrySize;
    baseline: string;
    private geometryObserver?;
    private geometryLeases;
    get geometryObservers(): 0 | 1;
    readonly task: FrameTask;
    rest(state?: State): Rest[];
    render(at: number): void;
    private write;
    constructor(runtime: WebRuntime, target: HTMLElement);
    hasOnlyLayoutTransform(layer: string): boolean;
    paintedLayoutTime(owner: Owner, layer: string, estimate: number, captured?: string): number;
    assert(allowGeometry?: boolean): CSSStyleDeclaration;
    private validateGeometry;
    refreshGeometry(): void;
    observeGeometry(): WebBinding;
    snapshot(state: State, at: number, controls?: Map<Owner, Control>): Contribution[];
    prepare(state: State, at: number, controls: Map<Owner, Control>): {
        animation: Animation | undefined;
        path: "scroll-timeline";
        transform: string;
        opacity: string;
        paint: Record<string, string>;
        duration: number;
        frames: Keyframe[];
    } | {
        duration: number;
        frames: Keyframe[];
        animation: globalThis.Animation | undefined;
        path: "scheduler";
        transform: string;
        opacity: string;
        paint: Record<string, string>;
    } | {
        animation: Animation | undefined;
        path: "finite";
        duration: number;
        frames: Keyframe[];
        transform: string;
        opacity: string;
        paint: Record<string, string>;
    };
    commit(state: State, prepared: ReturnType<Surface['prepare']>): void;
    restore(): void;
}
export declare class Owner implements PlaybackAnimation {
    private runtime;
    readonly duration: number;
    diagnosticReason?: WebDiagnosticReason;
    readonly finished: Promise<boolean>;
    readonly ready: Promise<void>;
    readonly entries: Set<Entry>;
    clock?: globalThis.Animation;
    pending: boolean;
    paused: boolean;
    settled: boolean;
    complete: boolean;
    private held;
    private anchor;
    private end;
    private resolve;
    private resolveReady;
    private notify;
    private arrive;
    private arrived;
    private cancelArrival?;
    feedback?: ReturnType<typeof animationHaptics>;
    constructor(runtime: WebRuntime, duration: number, at: number);
    time(at?: number): number;
    get progress(): number;
    set progress(value: number);
    pause(): void;
    play(): void;
    stop(properties?: readonly KeyframeProperty[], options?: {
        layer?: string;
    }): void;
    then<A = boolean, B = never>(onfulfilled?: ((value: boolean) => A | PromiseLike<A>) | null, onrejected?: ((reason: unknown) => B | PromiseLike<B>) | null): Promise<A | B>;
    prepare(control: Control, at: number): Animation | undefined;
    apply(control: Control, at: number, clock?: globalThis.Animation): void;
    private arrivalTime;
    private scheduleArrival;
    private watch;
    refresh(at: number): void;
    settle(completed: boolean, at: number): void;
}
/** Internal implementation. Package exports and framework adapters are separate work. */
export declare class WebRuntime {
    readonly document: Document;
    readonly sharedLayouts: Map<HTMLElement, WebSharedLayout>;
    nextShared: number;
    diagnostic?: DiagnosticCollector;
    readonly scopes: Set<WebMotionScope>;
    readonly resourceOwners: WeakMap<WebMotionResource, object>;
    readonly pointerFollowers: Set<WebPointerFollow>;
    readonly renderActivities: Set<RenderActivity>;
    readonly propertyResources: Set<{
        dispose(): void;
    }>;
    readonly viewportEntrances: Set<WebViewportEntrance>;
    readonly preferenceListeners: Set<() => void>;
    readonly preferenceTask: FrameTask;
    readonly view: Realm;
    readonly maxKeyframes: number;
    /** Whether the browser parses CSS `linear()` easing, for springs as two keyframes. */
    readonly linearEasing: boolean;
    settings: Required<WebConfig>;
    readonly presets: Map<string, Preset>;
    readonly surfaces: Map<HTMLElement, Surface>;
    readonly animations: Set<Owner>;
    readonly ownership: {
        get(target: HTMLElement, property: string): symbol | undefined;
        claim(target: HTMLElement, property: string): symbol;
        invalidate(target: HTMLElement, properties?: readonly string[] | undefined): void;
    };
    readonly observers: Map<Node, MutationObserver>;
    readonly presses: Map<HTMLElement, {
        handle: import("./press.js").WebPress;
        detach: () => void;
        refresh: () => void;
    }>;
    readonly interactions: Map<HTMLElement, Map<WebInteraction, () => void>>;
    readonly gestureInputs: WeakMap<HTMLElement, WebInteraction>;
    readonly zoomInputs: WeakMap<HTMLElement, WebInteraction>;
    readonly headerInputs: WeakMap<HTMLElement, WebInteraction>;
    readonly reorderInputs: WeakMap<HTMLElement, WebInteraction>;
    readonly drags: Map<HTMLElement, {
        handle: {
            readonly dragging: boolean;
            readonly settling: boolean;
            readonly paused: boolean;
            readonly disposed: boolean;
            readonly position: import("./drag.js").DragPoint;
            pause(): void;
            play(): void;
            readonly animation: (PlaybackAnimation & {
                readonly ready: Promise<void>;
            }) | undefined;
            update(state: {
                disabled: boolean;
            }): void;
            cancel: () => void;
            dispose: () => void;
        };
        refresh: () => void;
        detach: () => void;
    }>;
    readonly sizes: Map<HTMLElement, SizeOperation>;
    readonly heldLayoutNodes: WeakMap<HTMLElement, number>;
    readonly layouts: Map<HTMLElement, LayoutOperation>;
    readonly contactTransforms: WeakMap<PointerEvent, WeakMap<Owner, string>>;
    readonly captureLayoutContact: (event: PointerEvent) => void;
    nextLayout: number;
    nextInteraction: number;
    readonly preference: MediaQueryList;
    reported: boolean;
    disposed: boolean;
    pendingFrame?: FrameTask;
    readonly scheduler: FrameScheduler;
    readonly values: Set<NumericValue>;
    readonly playbacks: WeakSet<object>;
    readonly paths: Map<SVGGeometryElement, StrokeSurface>;
    readonly listControllers: Map<HTMLElement, ListChanges<unknown>>;
    readonly itemAnimations: Set<WebItemsAnimation>;
    readonly behaviorControllers: Set<MotionBehaviors<string>>;
    readonly rigControllers: Set<WebRig>;
    readonly stateControllers: Set<WebMotionStates<string, string>>;
    readonly groups: Set<MotionAnimation>;
    readonly groupVisibility: Set<() => void>;
    readonly timers: ContextTimers;
    readonly valueTracks: Set<ValueEntry>;
    readonly valueStates: Map<MotionInputNode, ValueState>;
    valueOps?: ValueSystem;
    valuePlayer?: ValuePlayer;
    /** Ends value bindings; installed with the first one. */
    unbinding?: (runtime: WebRuntime, surface: Surface, selected: ReadonlyMap<string, LiveEntry>) => void;
    scrollOps?: ScrollSystem;
    readonly valueTask: FrameTask;
    readonly scrollSources: Set<ScrollValueNode>;
    readonly scrollLinks: Map<HTMLElement, Set<WebScrollLink & {
        owns(): boolean;
    }>>;
    readonly nodes: WeakMap<object, NumericValue>;
    readonly visibility: () => void;
    loopTimer?: () => void;
    readonly report: (error: unknown) => void;
    constructor(document: Document, options?: RuntimeOptions, shared?: ValueShare);
    valueSystem(): ValueSystem;
    /** The live input value behind a handle of this runtime. */
    mutable(target: object): MotionInputNode;
    /** The surface of a target, created on first use. */
    surfaceOf(target: HTMLElement): Surface;
    now(): number;
    assert(): void;
    effective(): boolean;
    reduced(): boolean;
    reducedMotion(): boolean;
    onReducedMotion(listener: (reduced: boolean) => void): () => void;
    validate(options: WebConfig, current: Required<WebConfig>): Required<WebConfig>;
    configure(options: WebConfig): void;
    scope(setup?: (scope: WebMotionScope) => void): WebMotionScope;
    diagnosticEvent(reason: WebDiagnosticReason, owner?: object, target?: HTMLElement, property?: Property, layer?: string): void;
    watchPreference: (listener: () => void) => () => void;
    copyPreset(preset: Preset): Preset;
    /** Validate keyframes and options the way `play()` prepares them, without playing. */
    check(animation: Keyframes | string, options?: AnimateOptions | SpringName): void;
    definePreset(name: string, preset: Preset): void;
    targets(target: HTMLElement | readonly HTMLElement[]): HTMLElement[];
    refresh(target: HTMLElement): void;
    observeGeometry(target: HTMLElement): WebBinding;
    geometryLease(target: HTMLElement): WebBinding;
    rememberPlayback(animation: MotionAnimation): void;
    animate(target: HTMLElement | readonly HTMLElement[] | import('./value.js').WebMotionValue, animation: Keyframes | string | number | readonly (number | null)[], options?: AnimateOptions | WebValueAnimationOptions | SpringName): PlaybackAnimation & {
        readonly ready: Promise<void>;
    };
    sequence(steps: readonly WebStep[]): MotionAnimation;
    timeline(steps: readonly WebTimelineStep[]): TimelineAnimation;
    group(steps: readonly WebStep[] | readonly WebTimelineStep[], controlled: boolean): MotionAnimation;
    compileElements(targets: readonly HTMLElement[], plans: Plan[][], at: number): {
        surface: Surface;
        plans: {
            plan: Plan;
            track: Track;
            points: Point[];
        }[];
    }[];
    play(target: HTMLElement | readonly HTMLElement[], animation: Keyframes | string, options?: AnimateOptions | SpringName, privateLayer?: string, prepared?: Plan[][], loops?: boolean): PlaybackAnimation & {
        readonly ready: Promise<void>;
    };
    set(target: HTMLElement | readonly HTMLElement[], values: Values): PlaybackAnimation & {
        readonly ready: Promise<void>;
    };
    set(target: import('./value.js').WebMotionValue, value: number): void;
    layoutFor(node: Element): LayoutOperation | undefined;
    rest(state: State, key: string, property: Property, value: number, layer?: string): void;
    ensureRadius(state: State, surface: Surface, property: Property): void;
    transaction(proposals: Map<Surface, State>, at: number, controls?: Map<Owner, Control>, removed?: "cancel" | "finish"): void;
    /** Give every endless track of a surface the cycles ahead of its clock that fit the budget. */
    windowLoops(state: State, at: number, controls: Map<Owner, Control>): void;
    scheduleLoops(): void;
    renewLoops(all?: boolean): void;
    control(owner: Owner, control: Control): void;
    stopOwner(owner: Owner, selected?: readonly KeyframeProperty[], options?: {
        layer?: string;
    }): void;
    completeOwner(owner: Owner): void;
    stop(target: HTMLElement | readonly HTMLElement[] | import('./value.js').WebMotionValue, selected?: readonly KeyframeProperty[] | {
        layer?: string;
    }, options?: {
        layer?: string;
    }): void;
    remove(matches: (entry: Entry) => boolean, completed: boolean, includes?: (_surface: Surface) => boolean): void;
    preferenceChanged: () => void;
    schedulePending(): void;
    observe(): void;
    /**
     * Detached targets release, and so do mounted targets without a box, unless a
     * controller registered on the target keeps it and the target itself is still a box.
     */
    unavailable(target: HTMLElement): boolean;
    release(target: HTMLElement, detached?: boolean): void;
    forget(owner: Owner): void;
    /** Internal diagnostics for conformance fixtures, not a frame subscription. */
    inspect(target: HTMLElement): {
        pose?: import("./compose.js").Pose | undefined;
        bindings?: number | undefined;
        execution?: "scheduler" | "scroll-timeline" | "finite" | undefined;
        effects?: number | undefined;
        keyframes?: number | undefined;
        rebuilds?: number | undefined;
        tracks?: {
            property: Property;
            layer: string | undefined;
            time: number;
            clockTime: CSSNumberish | null | undefined;
            startTime: CSSNumberish | null | undefined;
            initialVelocity: number;
            from: number | undefined;
            position: number;
            velocity: number;
            duration: number;
            paused: boolean;
            pending: boolean;
        }[] | undefined;
        scopes: number;
        paths: number;
        itemAnimations: number;
        groups: number;
        timers: number;
        sharedLayouts: number;
        pointerFollowers: number;
        viewportEntrances: number;
        preferenceListeners: number;
        drags: number;
        targets: number;
        values: number;
        interactions: number;
        valueAnimations: number;
        valueTracks: {
            layer: string | undefined;
            from: number;
            initialVelocity: number;
            time: number;
            duration: number;
        }[];
        sizes: number;
        layouts: number;
        scrollSources: number;
        scheduler: {
            tasks: number;
            pending: boolean;
            frames: number;
        };
        animations: number;
        observers: number;
        geometryObservers: number;
        pendingFrame: boolean;
    };
    dispose(): void;
}
export declare const createWebRuntime: (document: Document, options?: RuntimeOptions, shared?: ValueShare) => WebRuntime;
import type { RenderActivity } from '../core/render-activity.js';
export {};
//# sourceMappingURL=runtime.d.ts.map