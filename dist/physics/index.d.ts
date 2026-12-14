import type { MotionScope } from '../motion-scope.js';
import type { Target } from '../types.js';
export interface PhysicsVector {
    x: number;
    y: number;
}
export interface PhysicsAttachment {
    /** Anchor in container-local DIPs. Scales proportionally when the board resizes. */
    anchor: PhysicsVector;
    /** Rest length in DIPs; remains fixed on resize. Default 0. */
    length?: number;
    /** Spring force per DIP, 1–1000; default 180. */
    stiffness?: number;
    /** Viscous damping, 0–120; default 24. */
    damping?: number;
    /** Optional native line, drawn from the anchor to the circle edge. */
    line?: {
        color: string;
        width?: number;
    };
}
export interface PhysicsSnap {
    /** 1–8 distinct circle centers. Selected natively on release; no initial selection. */
    points: readonly PhysicsVector[];
    stiffness?: number;
    damping?: number;
    /** Seconds of release-velocity projection for choosing a point, 0–.3; default .12. */
    projection?: number;
}
export interface PhysicsSpringDrag {
    type: 'spring';
    /** Temporary pointer spring rest length in DIPs, 0–10000; default 0. */
    length?: number;
    /** Spring force per DIP, 1–1000; default 180. */
    stiffness?: number;
    /** Viscous damping, 0–120; default 24. */
    damping?: number;
    /** Optional native tether, visible only during the gesture. */
    line?: {
        color: string;
        width?: number;
    };
}
/** Center-to-center spring. Body IDs are local to this world; rest length stays in DIPs on resize. */
export interface PhysicsBodySpring {
    id: string;
    from: string;
    to: string;
    length: number;
    stiffness?: number;
    damping?: number;
    line?: {
        color: string;
        width?: number;
    };
}
export interface CircleBody {
    id: string;
    /** A dedicated, square direct child of the container, sized to radius * 2. */
    view: Target;
    radius: number;
    /** Initial center in container-local DIPs, x right, y down. */
    x: number;
    y: number;
    mass?: number;
    /** DIPs per second; maximum speed 1200. */
    velocity?: PhysicsVector;
    attachment?: PhysicsAttachment;
    snap?: PhysicsSnap;
    /** Direct dragging by default. A spring drag keeps the body dynamic during contact. */
    drag?: 'direct' | PhysicsSpringDrag;
}
export interface PhysicsOptions {
    /** Up to 32 springs, four incident edges per body. Snap-controlled endpoints are excluded. */
    springs?: readonly PhysicsBodySpring[];
    /** DIPs/s². Defaults to { x: 0, y: 750 }. */
    gravity?: PhysicsVector;
    /** 0–1. Contacts slower than 40 DIPs/s settle without bouncing. Default .65. */
    restitution?: number;
    /** Exponential velocity damping per second, 0–20. Default .5. */
    damping?: number;
    reducedMotion?: 'pause' | 'continue';
    scope?: MotionScope;
}
export interface PhysicsSnapshot {
    springs: {
        id: string;
        from: string;
        to: string;
        length: number;
        stiffness: number;
        damping: number;
    }[];
    status: 'running' | 'sleeping' | 'paused' | 'detached' | 'invalid-bounds' | 'disposed';
    bodies: {
        id: string;
        x: number;
        y: number;
        vx: number;
        vy: number;
        radius: number;
        held: boolean;
        /** Temporary center target: pointer plus the initial center-to-contact offset, in local DIPs. */
        pointer: {
            anchor: PhysicsVector;
            length: number;
            stiffness: number;
            damping: number;
        } | null;
        /** Last native release, before snap selection or subsequent integration. */
        release: {
            x: number;
            y: number;
            vx: number;
            vy: number;
        } | null;
        attachment: {
            anchor: PhysicsVector;
            length: number;
            stiffness: number;
            damping: number;
        } | null;
        snap: {
            index: number;
            point: PhysicsVector;
            settled: boolean;
        } | null;
    }[];
    frames: number;
    steps: number;
    contacts: number;
    dragStarts: number;
    dragMoves: number;
    dragEnds: number;
    dragCancels: number;
    processingMs: number;
    /** Time discarded after UI stalls; the world never catches up without a bound. */
    droppedMs: number;
    clock: boolean;
    /** Native tether drawing resources retained by this world. */
    guides: number;
}
export interface PhysicsWorld {
    readonly disposed: boolean;
    readonly paused: boolean;
    pause(): void;
    play(): void;
    /** Restore the initial arrangement, scaled to the current container bounds. */
    reset(): void;
    /** Mass × DIPs/s. Ignored while paused, detached, reduced or being dragged. */
    impulse(id: string, impulse: PhysicsVector): void;
    /** Replace/remove the anchor spring without resetting velocity. Clears the selected snap. */
    attach(id: string, attachment: PhysicsAttachment | null): void;
    /** Add/replace a spring by identity, or remove it with null; preserve body velocities. */
    spring(id: string, spring: Omit<PhysicsBodySpring, 'id'> | null): void;
    /** Choose a configured snap point, including while paused. Ignored during an active drag. */
    snapTo(id: string, index: number): void;
    /** On-demand diagnostics; never installs a JS frame observer. */
    snapshot(): PhysicsSnapshot;
    dispose(): void;
}
/** Native, circle-only physics for 1–16 dedicated views. Create after layout. */
export declare function physicsWorld(target: Target, bodies: readonly CircleBody[], options?: PhysicsOptions): PhysicsWorld;
//# sourceMappingURL=index.d.ts.map