import type { Span } from './scan.js';
export interface Specifier extends Span {
    imported: string;
    local: string;
    type: boolean;
}
export interface NamedImport extends Span {
    specifiers: Specifier[];
}
/** `import { a, b as c } from 'module'` statements, with each specifier's span. */
export declare function importsFrom(source: string, module: string): NamedImport[];
/** The local names of `names` imported from `module`, mapped to what they import. */
export declare function localNames(source: string, module: string, names: readonly string[]): Map<string, string>;
/** Positions where `name` is used as a value or directive name, outside of `skip`. */
export declare function identifierUses(source: string, name: string, skip?: readonly Span[]): number[];
/**
 * Drops the specifiers in `candidates` that the module no longer uses from its imports of
 * `module`, and the statement when nothing is left.
 */
export declare function pruneImports(code: string, module: string, candidates: ReadonlySet<string>): string;
/** Where statements can be added: after leading comments and directives such as 'use client'. */
export declare function prologueEnd(code: string): number;
export declare const lineOf: (source: string, index: number) => number;
//# sourceMappingURL=modules.d.ts.map