import type { MotionDescription } from '../../core/description.js';
import type { AnimateOptions, Keyframes, Preset, SpringName } from '../types.js';
export declare const shorthands: Record<string, string[]>;
export declare const supported: RegExp;
export declare const expand: (property: string) => string[];
/** A call that needs the full engine on a runtime that still runs on the core. */
export declare function needsEngine(feature: string): never;
/** A Web `animate()` call as a #630 motion description. */
export declare function compile(animation: Keyframes | string, options: AnimateOptions | SpringName | undefined, presets: ReadonlyMap<string, Preset>): MotionDescription;
//# sourceMappingURL=compile.d.ts.map