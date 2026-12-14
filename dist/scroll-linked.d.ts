import { type ScrollValueOptions } from './motion-value.js';
import type { Keyframes, Target } from './types.js';
export interface ScrollLinkedOptions extends ScrollValueOptions {
    /** Scroll offsets in DIPs, mapped to progress 0 and 1. Either order is allowed. */
    range: readonly [number, number];
    /** Offset to read. Defaults to the vertical axis. */
    axis?: 'x' | 'y';
}
/** Builds one paused animation and scrubs it synchronously on scroll. */
export declare function scrollLinked(scrollView: Target, target: Target, keyframes: Keyframes, options: ScrollLinkedOptions): () => void;
//# sourceMappingURL=scroll-linked.d.ts.map