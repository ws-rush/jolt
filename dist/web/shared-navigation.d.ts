import type { PlatformHost } from './platform-host.js';
import type { WebInteraction, Uses } from './interaction.js';
import type { WebSharedLayoutOptions, WebSharedLayoutResult } from './shared-layout.js';
export interface WebSharedNavigationOptions extends WebSharedLayoutOptions {
    navigationTimeout?: number;
}
export interface WebSharedNavigationRequest {
    tag: string;
    /** Commit the route exactly once. Attach its destination before resolving. */
    navigate(context: {
        animated: false;
    }): unknown | Promise<unknown>;
    transition?: WebSharedLayoutOptions['transition'];
}
export interface WebSharedNavigationResult {
    status: WebSharedLayoutResult['status'] | 'failed';
    reason?: WebSharedLayoutResult['reason'] | 'busy' | 'paused' | 'disposed' | 'navigation-timeout' | 'navigation-error';
    navigated: boolean;
    error?: unknown;
}
export interface WebSharedNavigationOperation {
    readonly finished: Promise<WebSharedNavigationResult>;
    cancel(): void;
}
export interface WebSharedNavigation extends WebInteraction {
    readonly state: 'idle' | 'preparing' | 'running' | 'disposed';
    attach(target: HTMLElement, tag: string): () => void;
    navigate(request: WebSharedNavigationRequest): WebSharedNavigationOperation;
}
/** Router ownership stays with the application; cancellation only ends the visual flight. */
export declare function createSharedNavigation(container: HTMLElement, options: WebSharedNavigationOptions, host: PlatformHost & Uses<'sharedLayout'>): WebSharedNavigation;
//# sourceMappingURL=shared-navigation.d.ts.map