import { renderActivity } from './render-activity.js';
import { pointerFollow } from './pointer.js';
import { animate, decay } from './animate.js';
import { press } from './press.js';
import { drag } from './drag.js';
import { dropZones } from './drop-zones.js';
import { gradient } from './gradient.js';
import { haptic } from './haptics.js';
import { viewportEnter } from './viewport.js';
import { animateLayout } from './layout.js';
import { animateSize } from './size.js';
import { sequence, timeline } from './sequence.js';
import { type MotionState, type MotionDefinitions, type MotionStates, type MotionStatesOptions } from './motion-states.js';
import type { Target } from './types.js';
import { type OwnershipScope } from './scope-ownership.js';
export type { MotionResource, OwnershipScope } from './scope-ownership.js';
export interface MotionScope extends OwnershipScope {
    renderActivity: typeof renderActivity;
    pointerFollow: typeof pointerFollow;
    /** Observes until reset or disposal; suspension settles running entrances. */
    viewportEnter: typeof viewportEnter;
    /** Requests nothing and reports `blocked` while the scope is suspended. */
    haptic: typeof haptic;
    animateLayout: typeof animateLayout;
    animateSize: typeof animateSize;
    animate: typeof animate;
    decay: typeof decay;
    sequence: typeof sequence;
    timeline: typeof timeline;
    press: typeof press;
    drag: typeof drag;
    dropZones: typeof dropZones;
    /** Removed with the scope; suspension holds bindings until resume and stops concrete playback. */
    gradient: typeof gradient;
    states<T extends Record<string, Target | null>, const S extends Record<string, MotionState<keyof T>>>(targets: T, definitions: MotionDefinitions<T, S>, options?: Omit<MotionStatesOptions<Extract<keyof T, string>>, 'scope'>): MotionStates<Extract<keyof S, string>, Extract<keyof T, string>>;
}
/** Framework-independent ownership with automatic app background suspension. */
export declare function motionScope(): MotionScope;
//# sourceMappingURL=motion-scope.d.ts.map