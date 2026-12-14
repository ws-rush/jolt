import type { WebRuntime } from '../runtime.js';
import type { WebSpringOptions } from '../spring-value.js';
import type { WebReadableValue } from '../value.js';
export declare function springValue(runtime: WebRuntime, source: WebReadableValue, options?: WebSpringOptions): Omit<import("../spring-value.js").WebSpringValue, "to" | keyof import("../../core/scalar.js").ScalarOperations<WebReadableValue>> & WebReadableValue;
//# sourceMappingURL=spring-value.d.ts.map