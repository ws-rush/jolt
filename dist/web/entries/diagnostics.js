import { call, use } from '../engine.js';
import { diagnostics as diagnosticsInDiagnostics } from '../features/diagnostics.js';
export function diagnostics(motion, ...args) {
    return use(motion, (runtime) => call(diagnosticsInDiagnostics, runtime, args));
}
//# sourceMappingURL=diagnostics.js.map