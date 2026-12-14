import { View } from '@nativescript/core';
import type { MotionDocument } from '../core/description.js';
import { type InteractionAccessibility, type InteractionAccessibilityActions, type InteractionAccessibilityOptions, type InteractionTargetOptions } from '../core/interaction-control.js';
import { type GraphInputKind } from '../core/interaction-graph.js';
export type { InteractionAccessibility, InteractionAccessibilityActions, InteractionAccessibilityOptions, InteractionTargetOptions, MotionDocument, };
export interface InteractionOptions {
    /** Values for the document's parameters, such as measured sizes. */
    parameters?: Readonly<Record<string, number>>;
    /** Handlers for declared events. They are the only calls the interaction makes into JavaScript. */
    on?: Readonly<Record<string, (value: number) => void>>;
    /** Slots that become adjustable controls for a drag value, keyed by slot name. */
    accessibility?: InteractionAccessibilityOptions;
}
/** One input of the graph, for `gestureRelations` with other Jolt recognizers. */
export interface InteractionInput {
    readonly name: string;
    readonly kind: GraphInputKind;
}
export interface Interaction {
    /** The current value of a named value or `input.channel`, read from the native executor. */
    value(name: string): number;
    /** The current velocity of a named value or `input.channel`, per second. */
    velocity(name: string): number;
    /**
     * Move a drag value to `target`, within its bounds, with the value's own spring. One call into
     * the native executor; no JavaScript runs per frame. A moving value keeps its velocity unless
     * `options.velocity` replaces it, and a value under a finger leaves that finger.
     */
    to(name: string, target: number, options?: InteractionTargetOptions): void;
    /** A relation endpoint for one input; the interaction itself stands for its only input of a kind. */
    input(name: string): InteractionInput;
    /** Frames the native executor has stepped. */
    readonly frames: number;
    /** Events delivered to JavaScript. */
    readonly events: number;
    readonly paused: boolean;
    readonly disposed: boolean;
    /** Resolve the parameters again, keeping each dragged value where it is. */
    update(parameters: Readonly<Record<string, number>>): void;
    /** End every contact: drags return to their starting stop without velocity. */
    cancel(): void;
    pause(): void;
    play(): void;
    dispose(): void;
}
/**
 * Run interaction `name` of a motion document on native views. Input, springs, release rules
 * and bindings execute natively every frame; only the declared events call into JavaScript.
 *
 * ```ts
 * interaction(document, 'card', { card: surface }, { parameters: { width: 320 } })
 * ```
 */
export declare function interaction(document: MotionDocument, name: string, views: Readonly<Record<string, View>>, options?: InteractionOptions): Interaction;
//# sourceMappingURL=index.d.ts.map