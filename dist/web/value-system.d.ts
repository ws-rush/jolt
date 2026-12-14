import type { Track } from '../core/track.js';
import { type WebRuntime, type ValueState, type ValueEntry, Owner } from './runtime.js';
import type { SpringName } from './types.js';
import { type WebValueAnimationOptions } from './value-playback.js';
import type { MotionInputNode } from './value.js';
export declare function readValue(runtime: WebRuntime, state: ValueState, at?: number): {
    value: number;
    velocity: number;
    moving: boolean;
};
export declare function valueState(runtime: WebRuntime, source: MotionInputNode): ValueState;
export declare function claimValue(runtime: WebRuntime, entry: ValueEntry): void;
export declare function scheduleValues(runtime: WebRuntime): void;
export declare function sampleValues(runtime: WebRuntime): void;
export declare function removeValue(runtime: WebRuntime, entry: ValueEntry, completed: boolean): void;
export declare function resetValue(runtime: WebRuntime, source: MotionInputNode, layer?: string): void;
export declare function valueStep(runtime: WebRuntime, input: object, animation: number | readonly (number | null)[], options: WebValueAnimationOptions | SpringName | undefined): () => Owner;
export declare const valueSystem: {
    animateValue: typeof animateValue;
    mutable: typeof mutable;
    resetValue: typeof resetValue;
    removeValue: typeof removeValue;
    sampleValues: typeof sampleValues;
    scheduleValues: typeof scheduleValues;
    valueStep: typeof valueStep;
};
export type ValueSystem = typeof valueSystem;
export declare function installValues(runtime: WebRuntime): void;
export declare function mutable(runtime: WebRuntime, target: object): MotionInputNode;
export declare function animateValue(runtime: WebRuntime, target: object, frames: number | readonly (number | null)[], options?: WebValueAnimationOptions | SpringName): Owner;
export declare function playValueTrack(runtime: WebRuntime, source: MotionInputNode, track: Track, layer?: string): Owner;
//# sourceMappingURL=value-system.d.ts.map