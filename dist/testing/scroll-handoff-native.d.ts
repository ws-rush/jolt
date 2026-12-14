import { ScrollView } from '@nativescript/core';
import { GestureSurface } from '../gestures/index.js';
import { type HandoffIds } from './scroll-handoff.js';
import type { TraceMotion } from './trace.js';
import type { ReplayAdapter } from './replay.js';
/** Isolated native contact replay. Uses the production gesture session's consumption code.
 * It holds the sheet at release; free spring settling and OS recognition are separate tests.
 */
export declare function nativeScrollHandoffTraceGraph(motions: readonly TraceMotion[], surface: GestureSurface, scroll: ScrollView, ids?: HandoffIds): ReplayAdapter;
//# sourceMappingURL=scroll-handoff-native.d.ts.map