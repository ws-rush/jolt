import { type Declaration, type Edit, type ElementMotionOptions } from './element.js';
import { type StaticCall } from './scan.js';
export interface FrameworkMotionOptions extends ElementMotionOptions {
    /**
     * The statement that brings a module's compiled CSS into the build. The Vite and
     * webpack plugins point it at a stylesheet module; without it the CSS is only returned.
     */
    cssImport?: (css: string) => string;
}
export interface FrameworkMotionResult {
    code: string;
    /** The CSS the module needs, one rule set per distinct motion. */
    css: string;
    compiled: number;
    warnings: string[];
}
/** What compiled elements add to a module: its stylesheet and the in-view fallback. */
export declare class ModuleMotion {
    readonly source: string;
    readonly filename: string;
    readonly options: FrameworkMotionOptions;
    readonly rules: Map<string, string>;
    readonly fallbacks: Map<string, StaticCall>;
    readonly warnings: string[];
    readonly edits: Edit[];
    compiled: number;
    constructor(source: string, filename: string, options: FrameworkMotionOptions);
    /** Plans one element. Returns its classes and the declarations that compiled. */
    element<T>(declarations: readonly Declaration<T>[], describe: (source: T) => {
        at: number;
        name: string;
    }): import("./element.js").ElementPlan<T>;
    get css(): string;
    /** Statements to add to the module's script. */
    statements(): string;
    result(code: string): FrameworkMotionResult | undefined;
}
/** Adds the statements after any 'use client' or other directive at the top. */
export declare function prepend(code: string, statements: string): string;
/**
 * Compiles React hooks whose values are literals: `useAnimate`, `usePress`, `useHover` and
 * `useInView` from `@rafaelaugusto/jolt/web/react`, called as statements with a ref that
 * one element of the same component receives. The hook calls are removed, the element
 * gets classes and the module imports its CSS.
 */
export declare function compileReactMotion(source: string, filename: string, options?: FrameworkMotionOptions): FrameworkMotionResult | undefined;
/**
 * Compiles Solid directives whose values are literals: `use:animate`, `use:press`,
 * `use:hover` and `use:inView` from `@rafaelaugusto/jolt/web/solid`. The directives become
 * classes and the module imports its CSS.
 */
export declare function compileSolidMotion(source: string, filename: string, options?: FrameworkMotionOptions): FrameworkMotionResult | undefined;
//# sourceMappingURL=frameworks.d.ts.map