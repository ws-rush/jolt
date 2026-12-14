import type { GestureRecognizerKind } from './gesture-relations.js';
import type { MotionDocument } from './description.js';
import type { CompiledInteraction, GraphInputKind } from './interaction-graph.js';
/** Options for `to()`: the spring keeps the value's current velocity unless one is given. */
export interface InteractionTargetOptions {
    /** Initial velocity in the value's units per second. */
    velocity?: number;
    /** `false` jumps to the target without motion. Default `true`. */
    animated?: boolean;
}
/**
 * Makes the element of a slot an adjustable control for one drag value. Increment and
 * decrement move to the next and previous entry of `stops`; activation moves to `activate`.
 * Each change goes through the value's own spring and reports the value's release event, as a
 * finger release would.
 */
export interface InteractionAccessibility {
    /** The drag value the control adjusts. */
    value: string;
    /** Targets in order. Defaults to the value's snap stops in document order. */
    stops?: readonly number[];
    /** Spoken name of the control. */
    label?: string;
    /** Spoken value of a stop. Defaults to "2 of 4". */
    describe?: (value: number, index: number) => string;
    /** Target of the activate action (double tap, Enter or Space). */
    activate?: number;
    /** Names of the native custom actions. Default to Next, Previous and Activate. */
    actions?: InteractionAccessibilityActions;
}
export interface InteractionAccessibilityActions {
    next?: string;
    previous?: string;
    activate?: string;
}
export type InteractionAccessibilityOptions = Readonly<Record<string, InteractionAccessibility>>;
export interface AccessiblePlan {
    slot: number;
    node: number;
    value: string;
    stops: number[];
    label?: string;
    describe?: (value: number, index: number) => string;
    activate?: number;
    actions: Required<InteractionAccessibilityActions>;
    /** Event index of the settle event that refreshes the spoken value: declared or injected. */
    settled: number;
    /** Event index of the value's own release event, if the document declares one. */
    release: number;
}
/** Relation kind of each input kind, as `gestureRelations` names recognizers. */
export declare const recognizerKinds: Record<GraphInputKind, GestureRecognizerKind>;
/** The document with one settle event per accessible value, so the spoken value follows drags. */
export declare function accessibleDocument(document: MotionDocument, name: string, accessibility: InteractionAccessibilityOptions | undefined): MotionDocument;
/** True for events the adapter added for itself; they never reach application handlers. */
export declare const internalEvent: (event: string) => boolean;
export declare function accessiblePlan(compiled: CompiledInteraction, document: MotionDocument, name: string, accessibility: InteractionAccessibilityOptions | undefined): AccessiblePlan[];
/** Index of the stop nearest to `value`. */
export declare function nearestStop(stops: readonly number[], value: number): number;
/** The stop one step from `value`, or undefined at either end. */
export declare function stepStop(stops: readonly number[], value: number, direction: 1 | -1): number | undefined;
export declare function spokenValue(plan: AccessiblePlan, value: number): string;
/** Validate a `to()` call against the compiled graph; returns the node. */
export declare function targetNode(compiled: CompiledInteraction, name: string, target: number, options: InteractionTargetOptions | undefined): {
    node: number;
    velocity: number;
    animated: boolean;
};
/** The one input of a relation kind, or an error that names the inputs to choose from. */
export declare function inputOfKind(compiled: CompiledInteraction, kind: GestureRecognizerKind): number;
export declare function inputNamed(compiled: CompiledInteraction, name: string): number;
//# sourceMappingURL=interaction-control.d.ts.map