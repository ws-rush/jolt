import { type PreparedStep } from '../core/sequence.js';
import type { Animation } from '../core/playback.js';
import type { WebStep, WebTimelineStep } from './sequence.js';
export declare function sequenceSteps(steps: readonly WebStep[] | readonly WebTimelineStep[], controlled: boolean, prepare: (target: unknown, animation: unknown, options: unknown) => () => Animation): PreparedStep[];
//# sourceMappingURL=sequence-steps.d.ts.map