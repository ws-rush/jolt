import type { PlatformHost } from './platform-host.js';
import type { WebInteraction, Uses } from './interaction.js';
import type { SpringParams } from '../core/spring.js';
export type WebNavigationState = 'idle' | 'tracking' | 'finishing' | 'cancelling' | 'committing' | 'completed' | 'disposed';
export interface WebInteractiveNavigationOptions {
    axis?: 'x' | 'y';
    /** CSS pixels; defaults to the current viewport size. */
    distance?: number;
    /** Horizontal back starts at the leading edge; vertical defaults to the whole surface. */
    edgeWidth?: number;
    spring?: SpringParams;
    canBegin?: () => boolean;
    /** Application-owned routing, called once after the visual exit. False rolls back. */
    commit(context: {
        animated: false;
        signal: AbortSignal;
    }): boolean | void | Promise<boolean | void>;
    onState?: (state: WebNavigationState) => void;
    navigationTimeout?: number;
}
export interface WebInteractiveNavigation extends WebInteraction {
    readonly state: WebNavigationState;
    readonly progress: number;
    back(): void;
    cancel(): void;
}
export declare function createInteractiveNavigation(target: HTMLElement, options: WebInteractiveNavigationOptions, host: PlatformHost & Uses<'bindLayer' | 'gestures'>): WebInteractiveNavigation;
//# sourceMappingURL=interactive-navigation.d.ts.map