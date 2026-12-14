import { type WebMotion } from './context.js';
import type { ScrollSheetHost } from './platform-host.js';
/**
 * The engine's host once a feature attached the engine, as `./web/bottom-sheet` uses, and
 * otherwise the same contract on the core: interactions are released with the runtime, by
 * `release(target)` and when the document changes, without loading the engine.
 */
export declare function scrollSheetFeature<T>(motion: WebMotion, create: (host: ScrollSheetHost) => T): T;
//# sourceMappingURL=scroll-sheet-host.d.ts.map