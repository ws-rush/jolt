import { type CallSiteOptions } from './calls.js';
import { type FrameworkMotionOptions } from './frameworks.js';
export interface ModuleOptions extends FrameworkMotionOptions, CallSiteOptions {
    /** Compile declarative motion in components to CSS. Default true. */
    templates?: boolean;
    /** Rewrite `animate()` calls with static arguments. Default true. */
    callSites?: boolean;
}
export interface ModuleResult {
    code: string;
    css: string;
    compiled: number;
    warnings: string[];
}
/**
 * Everything the build plugins compile in one module: `v-motion` in Vue components, the
 * React, Svelte, Solid and Angular bindings, and static `animate()` calls.
 */
export declare function compileModule(code: string, file: string, options?: ModuleOptions): Promise<ModuleResult | undefined>;
//# sourceMappingURL=module.d.ts.map