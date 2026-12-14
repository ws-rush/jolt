import { use } from '../engine.js';
/** A sequence you can pause, resume and seek, with motion-value tuples and playable factories. */
export function timeline(motion, steps) {
    return use(motion, (runtime) => runtime.timeline(steps));
}
//# sourceMappingURL=timeline.js.map