import { type PathProperty } from './core/path-track.js';
export type { PathProperty } from './core/path-track.js';
import type { Track } from './track.js';
import { type Transition, type ResolvedTransition } from './transition.js';
import type { Keyframes, KeyframeProperty } from './types.js';
export interface PreparedPath {
    readonly properties: readonly PathProperty[];
    readonly starts: ReadonlyMap<PathProperty, number>;
    readonly transition: ResolvedTransition;
    track(property: PathProperty, offset: number, delay: number): Track;
}
export declare function preparePath(keyframes: Keyframes, base: Transition, overrides: Partial<Record<KeyframeProperty | 'path', Transition>>): PreparedPath | undefined;
//# sourceMappingURL=path.d.ts.map