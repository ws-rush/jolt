import type { ModuleOptions } from './module.js';
export interface JoltWebpackOptions extends Omit<ModuleOptions, 'cssImport'> {
    /**
     * `web` compiles declarative motion in Vue, React, Svelte, Solid and Angular components
     * to CSS and rewrites static `animate()` calls. `nativescript`
     * samples the curves of static presets and calls during the build and registers them
     * at startup. Default `web`.
     */
    platform?: 'web' | 'nativescript';
    /**
     * Folders or files scanned for static motion on NativeScript, relative to the webpack
     * context. Default `src` and `app`.
     */
    include?: string[];
}
interface Compiler {
    context: string;
    options: {
        entry: unknown;
        module: {
            rules: unknown[];
        };
    };
}
/**
 * Resolves static motion during a webpack build. On the Web, `v-motion` and the React,
 * Svelte, Solid and Angular bindings with literal values become CSS, which the app's own
 * CSS rules load, and static `animate()` calls skip the core. With `platform: 'nativescript'`, presets and
 * calls with static arguments are sampled now and registered when the app starts.
 *
 * ```js
 * const { JoltWebpackPlugin } = require('@rafaelaugusto/jolt/webpack')
 * config.plugin('jolt').use(JoltWebpackPlugin, [{ platform: 'nativescript' }])
 * ```
 */
export declare class JoltWebpackPlugin {
    readonly options: JoltWebpackOptions;
    constructor(options?: JoltWebpackOptions);
    apply(compiler: Compiler): void;
}
export {};
//# sourceMappingURL=webpack.d.ts.map