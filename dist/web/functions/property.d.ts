import type { WebMotion } from '../context.js';
import type { WebPropertyDefinition, WebProperty, WebPropertyGroup } from '../property.js';
export declare function property<T>(motion: WebMotion, target: object, definition: WebPropertyDefinition<T>): WebProperty<T>;
export declare function propertyGroup<const P extends Record<string, WebProperty<any>>>(motion: WebMotion, properties: P): WebPropertyGroup<P>;
//# sourceMappingURL=property.d.ts.map