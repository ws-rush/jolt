import { type ElementMotionOptions } from './element.js';
import { type StaticCall } from './scan.js';
export type VueMotionOptions = ElementMotionOptions;
export interface VueMotionResult {
    code: string;
    /** The CSS added to the component, one rule set per distinct motion. */
    css: string;
    compiled: number;
    warnings: string[];
}
/**
 * Compiles every static `v-motion` in a single-file component to CSS: the directive
 * becomes a class and the rules join the component as a `<style>` block. Directives with
 * values known only at runtime stay for the runtime `v-motion` directive.
 */
export declare function compileVueMotion(source: string, filename: string, options?: VueMotionOptions): Promise<VueMotionResult | undefined>;
/** Static motion in a component: directive values, transition props and script calls. */
export declare function vueStaticCalls(source: string, filename: string): Promise<{
    calls: StaticCall[];
    scripts: string[];
}>;
//# sourceMappingURL=vue.d.ts.map