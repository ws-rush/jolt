import { type ScrollView } from '@nativescript/core';
import { type HandoffIds } from './scroll-handoff.js';
import type { TraceRecorder } from './trace.js';
/** Opt-in raw OS contact capture, before recognizer arbitration. Only numeric window coordinates.
 * The accepted engine baseline normalizes these inputs; this does not record OS recognition decisions.
 */
export declare function observeScrollHandoffInputs(scroll: ScrollView, recorder: Pick<TraceRecorder, 'input'>, now: () => number, ids?: HandoffIds): () => void;
//# sourceMappingURL=handoff-recorder.d.ts.map