import { type ModuleOptions } from './module.js';
export type JoltPluginOptions = Omit<ModuleOptions, 'cssImport'>;
interface TransformContext {
    warn(message: string): void;
}
/**
 * Resolves static motion during a Vite build: `v-motion` in Vue components, the React,
 * Svelte, Solid and Angular bindings with literal values become CSS, and `animate()`
 * calls with static arguments play their embedded curves without the core.
 *
 * ```ts
 * import { jolt } from '@rafaelaugusto/jolt/vite'
 * export default defineConfig({ plugins: [jolt(), vue()] })
 * ```
 */
export declare function jolt(options?: JoltPluginOptions): {
    name: string;
    enforce: 'pre';
    resolveId(id: string): string | null;
    load(id: string): string | null;
    transform(this: TransformContext, code: string, id: string): Promise<{
        code: string;
        map: null;
    } | null>;
};
export {};
//# sourceMappingURL=vite.d.ts.map