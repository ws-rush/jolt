import { type WebPropertyDefinition, type WebProperty, type WebPropertyGroup } from '../property.js';
import type { WebRuntime } from '../runtime.js';
export declare function property<T>(runtime: WebRuntime, target: object, definition: WebPropertyDefinition<T>): WebProperty<T>;
export declare function propertyGroup<const P extends Record<string, WebProperty<any>>>(runtime: WebRuntime, properties: P): WebPropertyGroup<P>;
//# sourceMappingURL=property.d.ts.map