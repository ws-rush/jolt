import { type ScrollHeaderGeometry } from '../core/scroll-header.js';
import { type ReorderKey } from '../core/reorder.js';
import { type InteractionHost, type WebInteraction, type Uses } from './interaction.js';
export interface WebHeaderItem {
    key: ReorderKey;
    target: HTMLElement;
}
export interface WebRefreshContext {
    readonly cancelled: boolean;
    /** Guard invocation and anchor restoration; async callbacks must also check cancelled before their own writes. */
    commit(change: () => void | Promise<void>): Promise<boolean>;
}
export interface WebScrollHeaderOptions {
    header: HTMLElement;
    artwork?: HTMLElement;
    title?: HTMLElement;
    toolbarTitle?: HTMLElement;
    section?: HTMLElement;
    /** Defaults to measured header height; a function supports responsive geometry. */
    expanded?: number | (() => number);
    minimum: number | (() => number);
    parallax?: number;
    titleFade?: readonly [number, number];
    toolbarFade?: readonly [number, number];
    items?: () => readonly WebHeaderItem[];
    /** Input ancestor, or the scroll source itself. */
    inputSurface?: HTMLElement;
    onRefresh?: (context: WebRefreshContext) => void | Promise<void>;
    onRefreshError?: (error: unknown) => void;
    refreshThreshold?: number;
    /**
     * `'auto'` (default) lets the browser play the collapse, parallax and title fades
     * from a scroll timeline where it has one, so they need no script per frame.
     * `'scheduler'` updates them from script on every frame.
     */
    execution?: 'auto' | 'scheduler';
}
export interface WebScrollHeader extends WebInteraction {
    /** `'scroll-timeline'` while the browser plays the header from the scroll position. */
    readonly execution: 'scroll-timeline' | 'scheduler';
    readonly geometry: Readonly<ScrollHeaderGeometry>;
    readonly state: Readonly<{
        offset: number;
        progress: number;
        pull: number;
        refreshing: boolean;
        error: unknown;
    }>;
    remeasure(): void;
    preserveAnchor(change: () => void | Promise<void>): Promise<boolean>;
    scrollToItem(key: ReorderKey, options?: {
        behavior?: ScrollBehavior;
    }): boolean;
    scrollToTop(options?: {
        behavior?: ScrollBehavior;
    }): void;
    refresh(): Promise<boolean>;
    cancelRefresh(): void;
}
export declare function createScrollHeader(source: HTMLElement, options: WebScrollHeaderOptions, host: InteractionHost & Uses<'bindLayer' | 'gestures' | 'motionValue' | 'scrollValue'>): WebScrollHeader;
//# sourceMappingURL=scroll-header.d.ts.map