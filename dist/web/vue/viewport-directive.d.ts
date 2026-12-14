import type { ObjectDirective } from 'vue';
import { type RuntimeOptions, type WebRuntime, type WebViewportOptions } from '../public.js';
export interface WebViewportDirectiveOptions {
    /** A borrowed application context; cleanup only releases this directive's work. */
    runtime?: WebRuntime;
    config?: RuntimeOptions;
    viewport?: WebViewportOptions;
}
/** Create per application (including each SSR request), then register on plain HTML.
 * Mounted does not imply in-document: Nuxt/Suspense can mount in a detached tree. */
export declare function createViewportEnterDirective(options?: WebViewportDirectiveOptions): ObjectDirective<HTMLElement, WebViewportOptions | undefined>;
//# sourceMappingURL=viewport-directive.d.ts.map