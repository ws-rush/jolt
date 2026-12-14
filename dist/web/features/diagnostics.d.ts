import { type WebDiagnosticsOptions, type WebDiagnostics, DiagnosticCollector, type WebDiagnosticSnapshot } from '../diagnostics.js';
import type { WebRuntime } from '../runtime.js';
export declare function diagnostics(runtime: WebRuntime, options: WebDiagnosticsOptions): WebDiagnostics;
export declare function diagnosticSnapshot(runtime: WebRuntime, collector: DiagnosticCollector): Omit<WebDiagnosticSnapshot, 'events'>;
//# sourceMappingURL=diagnostics.d.ts.map