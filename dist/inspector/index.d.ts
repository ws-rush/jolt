import { type AdapterInspector, type AdapterInspectionSnapshot } from '../core/adapter-inspection.js';
export type { AdapterInspector, AdapterInspectionSnapshot, } from '../core/adapter-inspection.js';
import { type View } from '@nativescript/core';
import { type Animation } from '../engine.js';
import { type DerivedValue } from '../motion-value.js';
import { type Property } from '../properties.js';
import type { PlaybackAnimation } from '../playback.js';
export { inspectorSpring, springCode } from './tuning.js';
export { inspectorPlot } from './plot.js';
export type { InspectorSpring } from './tuning.js';
export interface InspectorEvent {
    at: number;
    property: Property;
    kind: 'start' | 'replace' | 'stop' | 'complete' | 'pause' | 'play' | 'seek';
    owner: string;
    previous?: string;
    label?: string;
    previousLabel?: string;
}
export interface InspectorSample {
    at: number;
    expected: number | null;
    observed: number | null;
    source: 'presentation-layer' | 'native-view' | 'unavailable';
}
export interface InspectorProperty {
    property: Property;
    layer?: string;
    owner: string;
    label: string;
    target: number;
    value: number;
    velocity: number;
    elapsed: number;
    delay: number;
    duration: number;
    paused: boolean;
}
export interface InspectorNode {
    id: string;
    label: string;
    kind: string;
    value: number;
    input?: InspectorNode;
    mappings: {
        input: number[];
        output: number[];
        clamp: boolean;
    }[];
}
export interface InspectorSnapshot {
    adapters: AdapterInspectionSnapshot;
    selected: string | null;
    property: Property;
    properties: InspectorProperty[];
    bindings: {
        property: Property;
        value: number;
        source: InspectorNode;
    }[];
    events: InspectorEvent[];
    samples: InspectorSample[];
    status: string;
    overhead: {
        reads: number;
        jsReadMs: number;
        hookMs: number;
        nativeSamples: number;
        nativeSampleMs: number;
        nativeDrainMs: number;
        dropped: number;
    };
}
export interface MotionInspector {
    readonly adapters: AdapterInspector;
    watch(view: View, id: string): () => void;
    select(id: string, property?: Property): void;
    label(animation: Animation | DerivedValue, label: string): void;
    read(): InspectorSnapshot;
    /** Explicit edit command; reading/selecting never changes playback. */
    control(animation: PlaybackAnimation, command: 'pause' | 'play' | 'seek', progress?: number): void;
    dispose(): void;
}
/** Import only inside a development entry. One inspector may own the optional hooks. */
export declare function createMotionInspector(options: {
    development: true;
    capacity?: number;
    hertz?: number;
}): MotionInspector;
//# sourceMappingURL=index.d.ts.map