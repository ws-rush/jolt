import { type ListView, type ScrollView, type View } from '@nativescript/core';
import { type SpringValue } from '../motion-value.js';
import type { ScrollHeaderGeometry } from './geometry.js';
export interface ScrollHeaderSnapshot {
    offset: number;
    minimumOffset: number;
    maximumOffset: number;
    phase: 'expanded' | 'between' | 'collapsed';
    refresh: 'idle' | 'pulling' | 'armed' | 'refreshing';
    /** Pull distance in DIPs while `refresh` is 'pulling' or 'armed'; zero otherwise. */
    pull: number;
    refreshRequests: number;
    updates: number;
    callbacks: number;
    first: number;
    visible: number;
    total: number;
}
export interface ScrollHeaderIndicatorSettings {
    indicator: boolean;
    /** ARGB. */
    color?: number;
    background?: number;
}
export interface ScrollHeaderRefreshSettings extends Partial<ScrollHeaderIndicatorSettings> {
    enabled: boolean;
    threshold: number;
}
export declare function announce(view: View, text: string): void;
export interface ScrollHeaderDriver {
    snapshot(): ScrollHeaderSnapshot;
    configure(geometry: ScrollHeaderGeometry, reduced: boolean): void;
    scroll(offset: number, animated: boolean): void;
    enabled(value: boolean): void;
    refreshing(value: boolean): void;
    indicator(settings: ScrollHeaderIndicatorSettings): void;
    rows(views: readonly View[]): void;
    dispose(): void;
}
export declare function createScrollHeaderDriver(list: ListView | ScrollView, value: SpringValue, views: {
    header: View;
    title: View;
    toolbarTitle: View;
    toolbar: View;
    diagnostic?: View;
}, geometry: ScrollHeaderGeometry, reduced: boolean, onState: () => void, refresh?: ScrollHeaderRefreshSettings): ScrollHeaderDriver;
//# sourceMappingURL=native.d.ts.map