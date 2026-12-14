import { type FrameworkMotionOptions, type FrameworkMotionResult } from './frameworks.js';
/**
 * Compiles Svelte actions whose values are literals: `use:animate`, `use:press`,
 * `use:hover` and `use:inView` from `@rafaelaugusto/jolt/web/svelte`. Each action becomes
 * a `class:` directive and the component's script imports the CSS.
 */
export declare function compileSvelteMotion(source: string, filename: string, options?: FrameworkMotionOptions): Promise<FrameworkMotionResult | undefined>;
//# sourceMappingURL=svelte.d.ts.map