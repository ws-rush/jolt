import type { RenderActivity } from './render-activity.js';
export type AdapterEventKind = 'prepare' | 'write' | 'start' | 'replace' | 'bind' | 'pause' | 'play' | 'seek' | 'cancel' | 'complete' | 'dispose';
export interface AdapterObservation {
    alive: boolean;
    values: readonly number[] | null;
    owner?: object;
    binding: boolean;
    paused?: boolean;
}
interface AdapterDefinition {
    name: string;
    units: readonly string[];
    platform: 'ios' | 'android' | 'web';
    target: object;
    read(): AdapterObservation;
}
export declare function registerAdapterInspection(property: object, definition: AdapterDefinition): void;
export declare function adapterEvent(property: object, kind: AdapterEventKind, owner?: object, previous?: object): void;
/** Disabled path performs one WeakMap lookup and allocates no timing/sample objects. */
export declare function adapterMeasure(property: object, kind: 'prepare' | 'write'): ((components?: number) => void) | undefined;
export interface AdapterInspectionEvent {
    sequence: number;
    at: number;
    target: string;
    kind: AdapterEventKind;
    owner?: number;
    previous?: number;
    ownerLabel?: string;
    previousLabel?: string;
    jsMs?: number;
    preparedComponents?: number;
}
export interface AdapterInspectionSnapshot {
    version: 1;
    properties: {
        id: string;
        name: string;
        units: string[];
        platform: 'ios' | 'android' | 'web';
        target: number;
        values: number[] | null;
        observation: 'adapter-read' | 'unavailable';
        owner?: number;
        ownerLabel?: string;
        binding: boolean;
        paused?: boolean;
    }[];
    activities: {
        id: string;
        active: boolean;
        suspended: boolean;
        references: number;
    }[];
    events: AdapterInspectionEvent[];
    cost: {
        reads: number;
        readMs: number;
        prepareMs: number;
        updateMs: number;
        writes: number;
        preparedComponents: number;
        droppedEvents: number;
    };
    /** No renderer, native sampling, allocator or GPU measurements are inferred. */
    unavailable: readonly ['gpuTime', 'nativeSamplingTime', 'allocatedBytes'];
}
export interface AdapterInspector {
    watch(property: object, id: string): () => void;
    activity(activity: RenderActivity, id: string): () => void;
    label(owner: object, label: string): void;
    read(): AdapterInspectionSnapshot;
    clear(): void;
    dispose(): void;
}
/** Explicit, bounded, pull-only registration. Weak references do not keep targets alive. */
export declare function createAdapterInspector(options: {
    development: true;
    capacity?: number;
    now(): number;
}): AdapterInspector;
export {};
//# sourceMappingURL=adapter-inspection.d.ts.map