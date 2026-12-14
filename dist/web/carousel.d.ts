import type { MotionDocument } from '../core/description.js';
import { type ScrollProperty } from '../core/scroll-interaction.js';
import { type WebInteraction } from './interaction.js';
import { type ScrollHost } from './scroll-host.js';
/** What moved the carousel: scrolling of any kind, its keys, or a call. */
export type WebCarouselCause = 'drag' | 'accessibility' | 'program';
/**
 * Values a slide takes one slide toward the start, at rest, and one slide toward the
 * end. A pair is `[away, rest]` on both sides.
 */
export type WebCarouselEffect = Partial<Record<ScrollProperty, readonly [number, number] | readonly [number, number, number]>>;
export interface WebCarouselOptions {
    /** Slides in order; the scroller's element children by default. */
    items?: readonly HTMLElement[];
    /** Where a resting slide sits in the scrollport. Defaults to `center`. */
    align?: 'start' | 'center' | 'end';
    /** `always` stops a fling at the next slide. Defaults to `normal`. */
    stop?: 'normal' | 'always';
    /** Transforms and opacity driven by each slide's distance from rest. */
    effect?: WebCarouselEffect;
    /** Accessible name for the carousel region. */
    label?: string;
    /** Arrow keys, Home and End on the focused carousel. Defaults to true. */
    keyboard?: boolean;
    onChange?: (index: number, cause: WebCarouselCause) => void;
}
export interface WebCarousel extends WebInteraction {
    readonly index: number;
    readonly count: number;
    /** `scroll-timeline` when the effect runs on the compositor, `scheduler` otherwise. */
    readonly execution: 'scroll-timeline' | 'scheduler';
    goTo(index: number, options?: {
        behavior?: 'smooth' | 'instant';
    }): void;
    next(): void;
    previous(): void;
    remeasure(): void;
}
/**
 * The carousel as an interaction description: a horizontal pan dragging the track
 * between slide offsets, and each slide's effect as a mapping of that position.
 */
export declare function carouselDescription(offsets: readonly number[], extents: readonly number[], max: number, effect: WebCarouselEffect): MotionDocument;
export declare function createCarousel(scroller: HTMLElement, options: WebCarouselOptions, host: ScrollHost): WebCarousel;
//# sourceMappingURL=carousel.d.ts.map