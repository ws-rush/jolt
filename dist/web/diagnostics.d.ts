import type { Property } from './types.js';
export type WebDiagnosticReason = 'claimed' | 'completed' | 'interrupted' | 'stopped' | 'released' | 'reduced-motion' | 'disposed' | 'adopted' | 'suspended' | 'resumed';
export interface WebDiagnosticEvent {
    sequence: number;
    time: number;
    reason: WebDiagnosticReason;
    owner?: number;
    target?: number;
    scope?: number;
    property?: Property;
    layer?: string;
}
export interface WebDiagnosticTarget {
    id: number;
    execution: string;
    channels: {
        property: Property;
        layer?: string;
        kind: 'animation' | 'value' | 'rest';
        owner?: number;
        paused?: boolean;
    }[];
}
export interface WebDiagnosticSnapshot {
    disposed: boolean;
    resources: Record<string, number | boolean>;
    targets: WebDiagnosticTarget[];
    events: WebDiagnosticEvent[];
}
export interface WebDiagnostics {
    /** Stable numeric identity, with no retained target or DOM content. */
    identify(value: object): number;
    /** Pull-only snapshot: no timers, observers or frame callbacks are installed. */
    snapshot(): WebDiagnosticSnapshot;
    clear(): void;
    dispose(): void;
}
export interface WebDiagnosticsOptions {
    development: true;
    /** Ring-buffer capacity, 1–2000. Default 200. */
    maxEvents?: number;
}
/** Stores numeric IDs only. Never keeps DOM, values or completed owners in history. */
export declare class DiagnosticCollector {
    private read?;
    private forget?;
    private readonly ids;
    private nextId;
    private sequence;
    private events;
    private final?;
    private ended;
    readonly capacity: number;
    constructor(options: WebDiagnosticsOptions, read?: (() => Omit<WebDiagnosticSnapshot, "events">) | undefined, forget?: (() => void) | undefined);
    id(value: object): number;
    record(event: Omit<WebDiagnosticEvent, 'sequence'>): void;
    snapshot(): WebDiagnosticSnapshot;
    end(): void;
    handle(): WebDiagnostics;
}
//# sourceMappingURL=diagnostics.d.ts.map