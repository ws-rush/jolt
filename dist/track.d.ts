import { type Track } from './core/track.js';
import type { Property } from './core/properties.js';
import type { ResolvedTransition } from './core/transition.js';
export { instantTrack, type Track } from './core/track.js';
/** Resolve native preferences at the boundary; all curve compilation is portable. */
export declare function createTrack(property: Property, keyframes: readonly number[], transition: ResolvedTransition, velocity: number): Track;
//# sourceMappingURL=track.d.ts.map