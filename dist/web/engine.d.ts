import { type Host, type WebMotion } from './context.js';
import { type WebRuntime as Runtime } from './runtime.js';
/** The full engine behind a runtime handle or scope, created on first use. */
export declare function engineOf(host: Host): Runtime;
/** The full engine for a runtime handle or scope, without adopting anything. */
export declare const engineFor: (motion: WebMotion) => Runtime;
export declare function use<T>(motion: WebMotion, create: (runtime: Runtime) => T, retain?: boolean): T;
export declare const call: (implementation: (runtime: Runtime, ...args: never[]) => unknown, runtime: Runtime, args: unknown[]) => unknown;
//# sourceMappingURL=engine.d.ts.map