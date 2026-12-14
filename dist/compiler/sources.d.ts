import type { CurveTable } from '../core/curve-tables.js';
export declare function staticCallsIn(file: string, source: string): Promise<import("./scan.js").StaticCall[]>;
/** Source files under the folders, or the files themselves, skipping dependencies. */
export declare function sourceFiles(folders: readonly string[]): string[];
/** Every curve table the static motion in these files needs. */
export declare function curveTablesFor(files: readonly string[]): Promise<CurveTable[]>;
//# sourceMappingURL=sources.d.ts.map