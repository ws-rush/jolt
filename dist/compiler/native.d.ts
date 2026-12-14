import type { CurveTable } from '../core/curve-tables.js';
import type { StaticCall } from './scan.js';
/**
 * The trajectories a native `animate()` call samples when it starts from rest at normal
 * speed, as tables the app registers at startup. Calls that depend on the current value,
 * a layer, a path or a color are left to the runtime.
 */
export declare function nativeCurveTables(call: StaticCall, custom?: ReadonlyMap<string, unknown>): CurveTable[];
/** The module a NativeScript build runs at startup to register its sampled curves. */
export declare function curveTableModule(tables: readonly CurveTable[], source?: string): string;
//# sourceMappingURL=native.d.ts.map