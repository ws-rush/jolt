import { ListView, ScrollView, Label, LayoutBase, View } from '@nativescript/core';
import { type ColorValue } from '../color.js';
import { type ScrollHeaderSnapshot } from './native.js';
import { type ScrollHeaderGeometry } from './geometry.js';
export type { ScrollHeaderGeometry, ScrollHeaderSnapshot };
export interface ScrollHeaderRefreshContext {
    /** Becomes true on pause, suspension, unload, replacement or disposal. */
    readonly cancelled: boolean;
    /** Apply loaded data at the current keyed scroll anchor. Stale commits are ignored. */
    commit(change: () => void | Promise<void>): Promise<boolean>;
}
export interface ScrollHeaderRefreshIndicator {
    /** The ring. */
    color?: ColorValue;
    /** The disc behind the ring. */
    backgroundColor?: ColorValue;
}
export interface ScrollHeaderRefreshAnnouncements {
    started?: string;
    succeeded?: string;
    failed?: string;
}
export interface ScrollHeaderOptions {
    /** Retained overlay siblings of the list. The header owns artwork/title descendants. */
    header: LayoutBase;
    artwork: View;
    title: View;
    toolbar: View;
    toolbarTitle: View;
    section: View;
    /** Fixed data-row height in DIPs. Row zero is a separate, non-accessible spacer. */
    rowHeight: number;
    /** Update only spacer row zero, then refresh the list. Called at layout boundaries. */
    setSpacerHeight(height: number): void;
    /** Original spacer height to restore at disposal; defaults to zero. */
    originalSpacerHeight?: number;
    expandedHeight?: number;
    minimumHeight?: number;
    parallax?: number;
    /** Fractions of the collapse range, from zero to one. */
    titleFade?: readonly [number, number];
    toolbarFade?: readonly [number, number];
    /** iOS bounce stretches artwork. Android ListView uses its ordinary no-stretch behavior. */
    stretch?: boolean;
    /** Stable data keys, excluding spacer row zero. Required by preserveAnchor(). */
    keys?: () => readonly string[];
    /** One callback per accepted pull. Await commit() after loading new data. */
    onRefresh?: (context: ScrollHeaderRefreshContext) => void | Promise<void>;
    onRefreshError?: (error: unknown) => void;
    /** Native pull distance in DIPs; defaults to 80. */
    refreshThreshold?: number;
    /**
     * Colors of the native pull-to-refresh ring. `false` hides it: `onState` then also
     * reports every change of `pull`, so the app can draw its own.
     */
    refreshIndicator?: boolean | ScrollHeaderRefreshIndicator;
    /** Spoken by the screen reader at each moment that has text. Nothing is spoken otherwise. */
    refreshAnnouncements?: ScrollHeaderRefreshAnnouncements;
    diagnostic?: Label;
    onState?: (state: ScrollHeaderSnapshot) => void;
}
export interface ScrollHeaderItem {
    key: string;
    target: View;
}
export interface ScrollViewHeaderOptions extends Omit<ScrollHeaderOptions, 'rowHeight' | 'setSpacerHeight' | 'originalSpacerHeight' | 'keys'> {
    /** Realized, vertically ordered rows; heights may differ. The app owns the children. */
    items(): readonly ScrollHeaderItem[];
}
export interface ScrollHeader {
    readonly ready: boolean;
    readonly disposed: boolean;
    readonly state: ScrollHeaderSnapshot;
    readonly geometry: ScrollHeaderGeometry | undefined;
    /** Coalesces concurrent calls. Resolves false on failure, cancellation or unavailable input. */
    refresh(): Promise<boolean>;
    cancelRefresh(): void;
    /** Recolors, hides or shows the native ring in place. Omitted colors keep their value. */
    setRefreshIndicator(indicator: boolean | ScrollHeaderRefreshIndicator): void;
    remeasure(): Promise<void>;
    preserveAnchor(change: () => void | Promise<void>): Promise<void>;
    /**
     * A data index (excluding the spacer) or a key from `keys()`/`items()`. Aligns below the
     * compact toolbar and pinned section. False for an unknown key or before the first layout.
     */
    scrollToItem(item: number | string, animated?: boolean): boolean;
    scrollToTop(animated?: boolean): void;
    pause(): void;
    play(): void;
    dispose(): void;
}
/** Core ListView adapter: one spacer, fixed data rows, retained header/toolbar/section. */
export declare function scrollHeader(list: ListView, options: ScrollHeaderOptions): ScrollHeader;
export declare function scrollHeader(list: ScrollView, options: ScrollViewHeaderOptions): ScrollHeader;
//# sourceMappingURL=index.d.ts.map