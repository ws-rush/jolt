export interface CallSiteOptions {
    /** The module compiled calls import their player from. */
    compiledModule?: string;
}
export interface CallSiteResult {
    code: string;
    compiled: number;
    warnings: string[];
}
/**
 * Rewrites a Web runtime whose every use is a static `animate()` call, a `sequence()` of
 * static steps, or a `definePreset()` with a literal preset. Those calls play effects
 * captured during the build, the presets resolve during the build, and the runtime becomes
 * a compiled one, so the module no longer needs the core. Runtimes with any other use keep
 * the core for all of their calls.
 */
export declare function compileCallSites(source: string, filename: string, options?: CallSiteOptions): CallSiteResult | undefined;
//# sourceMappingURL=calls.d.ts.map