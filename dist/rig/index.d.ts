import { type TimelineAnimation } from '../sequence.js';
import { type Transition, type SpringName } from '../transition.js';
import type { Target } from '../types.js';
import { type RigDefinition } from '../core/rig.js';
export type { RigDefinition, RigPart, RigSocket, RigTransform } from '../core/rig.js';
export interface Rig {
    readonly disposed: boolean;
    readonly paused: boolean;
    to(pose: string, transition?: Transition | SpringName): TimelineAnimation;
    /** Weighted offsets from rest; each channel normalizes weights above one. Missing channels use rest. */
    blend(poses: readonly {
        pose: string;
        weight: number;
    }[], transition?: Transition | SpringName): TimelineAnimation;
    /** Replace/detach views atomically; the application owns the native hierarchy. */
    attach(targets: Record<string, Target | null>): void;
    /** Accessory must be a direct native child of its socket's part. No reparenting. */
    accessory(socket: string, target: Target | null): void;
    /** Sample a socket in the root part's parent's coordinates; no observer is installed. */
    point(socket: string): {
        x: number;
        y: number;
    };
    refresh(): void;
    pause(): void;
    play(): void;
    stop(): void;
    dispose(): void;
}
/** Native view articulation, with no JavaScript frame loop or asset ownership. */
export declare function rig2d(definition: RigDefinition, targets?: Record<string, Target | null>): Rig;
//# sourceMappingURL=index.d.ts.map