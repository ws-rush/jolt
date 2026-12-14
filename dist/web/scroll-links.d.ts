import type { Host } from './context.js';
import { type WebScrollSource, type WebScrollValueOptions, type WebScrollValue, type WebScrollKeyframes, type WebScrollOptions, type WebScrollLink } from './scroll.js';
import { type ValueHost } from './value-host.js';
export declare function createScrollLinked(values: ValueHost, host: Host, source: WebScrollSource, target: HTMLElement, frames: WebScrollKeyframes, options: WebScrollOptions): WebScrollLink;
export declare function createScrollValue(values: ValueHost, host: Host, source?: WebScrollSource, options?: WebScrollValueOptions): WebScrollValue;
//# sourceMappingURL=scroll-links.d.ts.map