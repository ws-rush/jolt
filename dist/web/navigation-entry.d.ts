import { type WebSharedNavigationResult } from './shared-navigation.js';
import type { PlatformHost } from './platform-host.js';
import type { WebInteraction, Uses } from './interaction.js';
import type { WebReturnTarget } from './return-target.js';
import type { WebPhotoDismissal } from './zoomable.js';
import type { WebSharedLayoutOptions } from './shared-layout.js';
export interface WebNavigationEntryOptions extends WebSharedLayoutOptions {
    tag: string;
    source(): HTMLElement | undefined;
    detail(): HTMLElement | undefined;
    returnTarget: WebReturnTarget;
    /** Resolve only once the list route has committed. False leaves detail usable. */
    back(context: {
        animated: false;
        signal: AbortSignal;
    }): boolean | void | Promise<boolean | void>;
    navigationTimeout?: number;
    onState?: (state: WebNavigationEntry['state']) => void;
}
export interface WebNavigationEntry extends WebInteraction {
    readonly state: 'ready' | 'opening' | 'idle' | 'returning' | 'returned' | 'disposed';
    open(navigate: (context: {
        animated: false;
        signal: AbortSignal;
    }) => unknown | Promise<unknown>): Promise<WebSharedNavigationResult>;
    back(): Promise<WebSharedNavigationResult>;
    /** Captures the current zoom/dismissal pose before routing, carrying release velocity. */
    returnFrom(intent: WebPhotoDismissal): Promise<WebSharedNavigationResult>;
}
export declare function createNavigationEntry(container: HTMLElement, options: WebNavigationEntryOptions, host: PlatformHost & Uses<'sharedLayout'>): WebNavigationEntry;
//# sourceMappingURL=navigation-entry.d.ts.map