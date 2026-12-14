import { type View } from '@nativescript/core';
import type { PhysicsSnapshot, PhysicsVector } from './index.js';
export interface CircleDriver {
    enabled(active: boolean): void;
    resize(width: number, height: number): void;
    impulse(index: number, x: number, y: number): void;
    attach(index: number, options: NativeAttachment | null): void;
    spring?(slot: number, options: NativeBodySpring | null): void;
    snapTo(index: number, target: number): void;
    reset(): void;
    snapshot(): Omit<PhysicsSnapshot, 'bodies' | 'springs'> & {
        bodies: Omit<PhysicsSnapshot['bodies'][number], 'id'>[];
    };
    dispose(): void;
}
export interface NativeBodySpring extends Omit<NativeAttachment, 'x' | 'y'> {
    a: number;
    b: number;
}
export interface NativeAttachment {
    x: number;
    y: number;
    length: number;
    stiffness: number;
    damping: number;
    line: {
        color: number;
        width: number;
    } | null;
}
interface Configuration {
    width: number;
    height: number;
    gravity: PhysicsVector;
    restitution: number;
    damping: number;
    bodies: {
        x: number;
        y: number;
        radius: number;
        mass: number;
        vx: number;
        vy: number;
        attachment: NativeAttachment | null;
        drag: Omit<NativeAttachment, 'x' | 'y'> | null;
        snap: {
            points: PhysicsVector[];
            stiffness: number;
            damping: number;
            projection: number;
        } | null;
    }[];
}
export type CircleFactory = (container: View, views: readonly View[], options: Configuration) => CircleDriver;
/** Internal test seam; not exported from the physics entry. */
export declare function setCircleFactory(factory: CircleFactory | undefined): void;
export declare const createCircleDriver: CircleFactory;
export {};
//# sourceMappingURL=native.d.ts.map