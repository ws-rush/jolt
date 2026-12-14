/**
 * The interaction executor. It reads the packed program from `compileInteraction`, takes input
 * from an adapter (contact, pointer location, recognition, movement and release of pans, pinches
 * and rotations, presses) and targets from the app, steps springs on the adapter's frame clock
 * and queues only declared events. `JoltInteractionCore.h` (iOS) and `InteractionCore.java`
 * (Android) are line-for-line ports; keep the three in step. The program layout is in
 * `benchmarks/interaction-program.md`.
 */
export declare const restDelta = 0.001;
export declare const restSpeed = 0.01;
/** Exact constant-target spring step, identical to JoltSpringState.h and SpringState.java. */
export declare function advanceSpring(state: {
    position: number;
    velocity: number;
}, target: number, stiffness: number, damping: number, mass: number, seconds: number): void;
export declare class InteractionCore {
    readonly inputCount: number;
    readonly nodeCount: number;
    readonly eventCount: number;
    private readonly inputKind;
    private readonly inputAxis;
    private readonly active;
    private readonly touching;
    private readonly translation;
    private readonly pointer;
    private readonly speed;
    private readonly scale;
    private readonly rotation;
    private readonly kind;
    private readonly source;
    private readonly channel;
    private readonly axis;
    private readonly fromPointer;
    private readonly min;
    private readonly max;
    private readonly rubberband;
    private readonly stiffness;
    private readonly damping;
    private readonly mass;
    private readonly projection;
    private readonly snaps;
    private readonly dismiss;
    private readonly sources;
    private readonly programs;
    private readonly slotValue;
    private readonly slotVelocity;
    private readonly state;
    private readonly target;
    private readonly held;
    private readonly moving;
    private readonly start;
    private readonly finger;
    private readonly length;
    private readonly interrupted;
    private readonly resume;
    private readonly jumped;
    private readonly settling;
    private readonly releaseEvent;
    private readonly settleEvent;
    private readonly crossEvent;
    private readonly crossNode;
    private readonly crossAt;
    private readonly crossDirection;
    private readonly crossLast;
    private readonly queue;
    private reducedMotion;
    private dirty;
    /** Frames stepped since creation; adapters report it, tests count it. */
    frames: number;
    constructor(packed: readonly number[]);
    value(node: number): number;
    velocity(node: number): number;
    /** Whether the adapter should keep its frame clock running. Input always asks for a frame. */
    get isMoving(): boolean;
    setReduced(value: boolean): void;
    /** Events since the last drain, as [event, value] pairs. */
    drain(): number[];
    private set;
    private channels;
    private extent;
    private resist;
    private known;
    private follows;
    private pointed;
    /**
     * Where the pointer is on a pan's view, relative to its top-left corner. Adapters report it
     * before `contact` and before every `move` of a pan.
     */
    locate(input: number, x: number, y: number): void;
    /**
     * Touch down on an input's view: a moving value stops where it is, as on every native
     * surface, and a value that starts at the pointer moves there. Touch up before the input
     * activates lets a stopped value continue; `cancelled` returns a moved one.
     */
    contact(input: number, down: boolean, cancelled?: boolean): void;
    /** The input is recognized: a pan past its slop, a pinch or a rotation. */
    begin(input: number): void;
    /** Pan movement since the last call, with the pan's velocity. */
    move(input: number, dx: number, dy: number, vx: number, vy: number): void;
    /** Pinch scale change since the last call (a factor) and the pinch velocity in scale/s. */
    pinch(input: number, factor: number, velocity: number): void;
    /** Rotation since the last call in degrees, and the rotation velocity in degrees/s. */
    rotate(input: number, degrees: number, velocity: number): void;
    /**
     * The input ends. `vx` and `vy` are a pan's release velocity; a pinch or rotation passes its
     * own velocity as `vx`. Held values take their release rule, or return when `cancelled`.
     */
    end(input: number, vx: number, vy: number, cancelled: boolean): void;
    press(input: number, down: boolean): void;
    /**
     * Move a drag value to `target`, clamped to its bounds, with its own spring. A held value
     * leaves the contact that holds it; the rest of that contact keeps going. Without
     * `velocity` the value keeps the one it has, so interrupting a moving spring is continuous.
     * Returns false for a node that is not a drag value.
     */
    to(node: number, target: number, velocity?: number, animated?: boolean): boolean;
    /** Cancel every contact: active drags return to their stop without velocity. */
    cancel(): void;
    private rest;
    private release;
    private evaluate;
    private advance;
    /** Advance one frame of `seconds`, in the same 1/240 s substeps as live springs. */
    step(seconds: number): boolean;
    private detect;
    private scan;
}
//# sourceMappingURL=interaction-core.d.ts.map