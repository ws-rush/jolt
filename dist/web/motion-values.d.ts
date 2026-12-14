import { type WebSpringOptions } from './spring-value.js';
import { type WebReadableValue } from './value.js';
import { type ValueHost } from './value-host.js';
export declare function createMotionValue(values: ValueHost, initial: number): import("./value.js").WebValueHandle & Pick<import("./value.js").WebMotionValue, "set"> & WebReadableValue;
export declare function createSpringValue(values: ValueHost, source: WebReadableValue, options?: WebSpringOptions): Omit<import("./spring-value.js").WebSpringValue, "to" | keyof import("../core/scalar.js").ScalarOperations<WebReadableValue>> & WebReadableValue;
//# sourceMappingURL=motion-values.d.ts.map