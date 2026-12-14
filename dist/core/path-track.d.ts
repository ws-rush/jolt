import type { MotionPath } from './svg-path.js';
import { type CompilationSettings, type Track } from './track.js';
import type { ResolvedTransition } from './transition.js';
export type PathProperty = 'x' | 'y' | 'rotate';
/** Compile timing once for all coordinates. Geometry is in the caller's local units. */
export declare function compilePath(geometry: MotionPath, transition: ResolvedTransition, settings: Readonly<CompilationSettings>): (property: PathProperty, offset: number, requestedDelay?: number) => Track;
//# sourceMappingURL=path-track.d.ts.map