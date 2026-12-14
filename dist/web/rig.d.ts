import { type RigChannel, type RigDefinition, type RigTransform } from '../core/rig.js';
import type { WebAnimation } from './public.js';
import type { WebMotionScope } from './scope.js';
import type { SpringName, Transition } from './types.js';
export type { RigDefinition, RigPart, RigSocket, RigTransform } from '../core/rig.js';
export interface WebRig {
    readonly disposed: boolean;
    readonly paused: boolean;
    to(pose: string, transition?: Transition | SpringName): WebAnimation;
    blend(poses: readonly {
        pose: string;
        weight: number;
    }[], transition?: Transition | SpringName): WebAnimation;
    attach(targets: Record<string, HTMLElement | null>): void;
    accessory(socket: string, target: HTMLElement | null): void;
    /** CSS pixels in the root part's parent's border-box coordinates. */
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
export interface RigHost {
    document: Document;
    scope(): WebMotionScope;
    validate(target: HTMLElement): void;
    read(target: HTMLElement, key: RigChannel, model?: boolean): number;
    revision(target: HTMLElement, key: RigChannel): symbol | undefined;
    set(target: HTMLElement, values: RigTransform): void;
    refresh(target: HTMLElement): void;
    animate(batch: readonly {
        target: HTMLElement;
        values: RigTransform;
        rotation?: readonly [number, number];
    }[], transition: Transition | SpringName): WebAnimation;
    forget(): void;
}
export declare function createRig(definition: RigDefinition, targets: Record<string, HTMLElement | null>, host: RigHost): WebRig;
//# sourceMappingURL=rig.d.ts.map