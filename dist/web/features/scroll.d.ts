import type { Host } from '../context.js';
import type { WebRuntime } from '../runtime.js';
import { type WebScrollSource, ScrollValueNode, ScrollLinkedNode, nativeScrollBinding } from '../scroll.js';
import type { ValueHost } from '../value-host.js';
export declare const scrollSystem: {
    binding: typeof nativeScrollBinding;
    linked: (source: object) => source is ScrollLinkedNode;
};
export type ScrollSystem = typeof scrollSystem;
export declare function scrollNode(runtime: WebRuntime, source: WebScrollSource, axis?: 'x' | 'y'): ScrollValueNode;
/** A scroll offset value on the core, or on the engine once a feature brought it in. */
export declare function scrollSource(values: ValueHost, host: Host, source: WebScrollSource, axis?: 'x' | 'y'): ScrollValueNode;
//# sourceMappingURL=scroll.d.ts.map