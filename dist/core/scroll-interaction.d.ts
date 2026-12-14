import { type MotionDocument } from './description.js';
/** Properties a scroll position can drive without layout or paint. */
export declare const scrollProperties: readonly ["opacity", "x", "y", "scale", "scaleX", "scaleY", "rotate", "rotateX", "rotateY"];
export type ScrollProperty = (typeof scrollProperties)[number];
/** A piecewise linear function of the drag value: `[value, output]`, values increasing. */
export type ScrollCurve = readonly (readonly [number, number])[];
export interface ScrollStop {
    value: number;
    /** The dismiss event emitted when scrolling settles here. */
    event?: string;
}
export interface ScrollBinding {
    target: string;
    property: ScrollProperty;
    curve: ScrollCurve;
}
export interface ScrollEvent {
    name: string;
    crosses: number;
    direction: 'up' | 'down' | 'any';
    curve: ScrollCurve;
}
/**
 * An interaction whose values are functions of one pan, run by the platform's own
 * scrolling. The pan's target moves with the scroll offset; every other binding is a
 * curve over the drag value, and events are evaluated where scrolling settles.
 */
export interface ScrollPlan {
    input: string;
    target: string;
    handle?: string;
    axis: 'x' | 'y';
    value: string;
    /** The drag values scrolling can reach, smallest first. */
    range: readonly [number, number];
    initial: number;
    stops: readonly ScrollStop[];
    bindings: readonly ScrollBinding[];
    events: readonly ScrollEvent[];
}
/** Linear interpolation over a curve, holding the end values. */
export declare function sampleCurve(curve: ScrollCurve, value: number): number;
/**
 * Compile one interaction of a description into scroll stops and curves. Throws when
 * part of the graph depends on time or on input other than the drag position: springs,
 * pan velocity and pinch need a gesture executor.
 */
export declare function scrollPlan(document: MotionDocument, name: string, parameters?: Readonly<Record<string, number>>): ScrollPlan;
/** `scrollPlan` for a description that is already known to be valid. */
export declare function compileScrollPlan(document: MotionDocument, name: string, parameters?: Readonly<Record<string, number>>): ScrollPlan;
/** Events whose value crossed its threshold between two settled drag values. */
export declare function crossedEvents(plan: Pick<ScrollPlan, 'events'>, from: number, to: number): string[];
//# sourceMappingURL=scroll-interaction.d.ts.map