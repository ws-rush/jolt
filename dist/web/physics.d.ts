import { type WebInteraction, type Uses } from './interaction.js';
import type { PlatformHost } from './platform-host.js';
export interface WebPhysicsVector {
    x: number;
    y: number;
}
export interface WebPhysicsLine {
    color?: string;
    width?: number;
}
export interface WebPhysicsAttachment {
    anchor: WebPhysicsVector;
    length?: number;
    stiffness?: number;
    damping?: number;
    line?: WebPhysicsLine;
}
export interface WebPhysicsSnap {
    points: readonly WebPhysicsVector[];
    stiffness?: number;
    damping?: number;
    projection?: number;
}
export type WebPhysicsDrag = 'direct' | {
    type: 'spring';
    length?: number;
    stiffness?: number;
    damping?: number;
    line?: WebPhysicsLine;
};
export interface WebCircleBody {
    id: string;
    view: HTMLElement;
    radius: number;
    x: number;
    y: number;
    mass?: number;
    velocity?: WebPhysicsVector;
    attachment?: WebPhysicsAttachment;
    snap?: WebPhysicsSnap;
    drag?: WebPhysicsDrag;
}
export interface WebPhysicsSpring {
    id: string;
    from: string;
    to: string;
    length: number;
    stiffness?: number;
    damping?: number;
    line?: WebPhysicsLine;
}
export interface WebPhysicsOptions {
    gravity?: WebPhysicsVector;
    restitution?: number;
    damping?: number;
    reducedMotion?: 'pause' | 'continue';
    springs?: readonly WebPhysicsSpring[];
}
export interface WebPhysicsSnapshot {
    status: 'running' | 'sleeping' | 'paused' | 'invalid-bounds' | 'disposed';
    width: number;
    height: number;
    frames: number;
    steps: number;
    contacts: number;
    droppedMs: number;
    bodies: {
        id: string;
        x: number;
        y: number;
        vx: number;
        vy: number;
        radius: number;
        held: boolean;
        snapIndex: number | null;
        release: {
            x: number;
            y: number;
            vx: number;
            vy: number;
        } | null;
    }[];
}
export interface WebPhysicsWorld extends WebInteraction {
    reset(): void;
    impulse(id: string, impulse: WebPhysicsVector): void;
    attach(id: string, attachment: WebPhysicsAttachment | null): void;
    spring(id: string, spring: Omit<WebPhysicsSpring, 'id'> | null): void;
    snapTo(id: string, index: number): void;
    snapshot(): WebPhysicsSnapshot;
}
export declare function createPhysicsWorld(container: HTMLElement, bodies: readonly WebCircleBody[], options: WebPhysicsOptions, host: PlatformHost & Uses<'bindLayer' | 'motionValue'>): WebPhysicsWorld;
//# sourceMappingURL=physics.d.ts.map