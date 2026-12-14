import { type PlaybackAnimation } from '../core/playback.js';
import { inspectorSpring, type InspectorSpring } from '../core/inspector-spring.js';
import type { WebRuntime, WebDiagnostics } from './public.js';
import { type PlotEvent } from '../core/inspection-plot.js';
export { inspectorPlot } from '../core/inspection-plot.js';
export type { PlotSample, PlotEvent } from '../core/inspection-plot.js';
export { inspectorSpring } from '../core/inspector-spring.js';
export type { InspectorSpring } from '../core/inspector-spring.js';
export type { AdapterInspector, AdapterInspectionSnapshot, } from '../core/adapter-inspection.js';
export declare function springCode(options: {
    target?: string;
    to: number;
    spring: InspectorSpring;
}): string;
/** Opt-in pull-only tools. The application keeps ownership of watched targets and animations. */
export declare function createMotionInspector(document: Document, runtime: WebRuntime, options: {
    development: true;
    capacity?: number;
    /** Borrow an existing diagnostic collector, leaving its disposal to the caller. */
    diagnostics?: WebDiagnostics;
}): {
    adapters: import("../core/adapter-inspection.js").AdapterInspector;
    /** Explicit pull sampling; no timer, animation-frame loop or inferred GPU observation. */
    sample(id: string, property: 'x' | 'y' | 'opacity', expected: number | null, event?: PlotEvent): {
        id: string;
        property: "opacity" | "x" | "y";
        at: number;
        expected: number | null;
        observed: number | null;
        source: "computed-style" | "unavailable";
        event?: PlotEvent | undefined;
    };
    samples(id: string, property: 'x' | 'y' | 'opacity'): {
        at: number;
        expected: number | null;
        observed: number | null;
        event?: PlotEvent;
        id: string;
        property: 'x' | 'y' | 'opacity';
        source: 'computed-style' | 'unavailable';
    }[];
    plot(id: string, property: 'x' | 'y' | 'opacity'): string;
    clearSamples(): void;
    watch(target: HTMLElement, id: string): () => void;
    track(animation: PlaybackAnimation, id: string): () => void;
    control(id: string, command: 'pause' | 'play' | 'seek' | 'stop', progress?: number): void;
    /** Only the application callback can replace its animation. No hidden preview owner. */
    tune(spring: InspectorSpring, apply: (settings: ReturnType<typeof inspectorSpring>) => void): import("../core/spring.js").SpringParams & {
        type: 'spring';
    };
    read(): {
        version: 1;
        targets: {
            id: string;
            target: number;
            transform: string;
            opacity: number;
        }[];
        playback: {
            id: string;
            owner: number;
            time: number;
            duration: number;
            paused: boolean;
            completed: boolean;
        }[];
        diagnostics: import("./diagnostics.js").WebDiagnosticSnapshot;
        adapters: import("../core/adapter-inspection.js").AdapterInspectionSnapshot;
    };
    dispose(): void;
};
export type WebMotionInspector = ReturnType<typeof createMotionInspector>;
//# sourceMappingURL=inspector.d.ts.map