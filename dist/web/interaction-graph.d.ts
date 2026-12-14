import type { MotionDocument } from '../core/description.js';
import { type InteractionAccessibilityOptions, type InteractionTargetOptions } from '../core/interaction-control.js';
import { type GraphInputKind } from '../core/interaction-graph.js';
import { type InteractionHost, type Uses, type WebInteraction } from './interaction.js';
export interface WebInteractionOptions {
    /** Values for the document's parameters, such as measured sizes. */
    parameters?: Readonly<Record<string, number>>;
    /** Handlers for declared events. They are the only calls the graph makes into application code. */
    on?: Readonly<Record<string, (value: number) => void>>;
    /** Slots that become adjustable controls (role="slider") for a drag value, keyed by slot name. */
    accessibility?: InteractionAccessibilityOptions;
    /**
     * Let a pan start on a button, link, `[role="button"]` or non-text input inside its element,
     * as native pans do. The pan takes the pointer once it passes the slop and the click that
     * would follow is suppressed; a press that stays below the slop still clicks. Text fields,
     * selects and editable content keep their pointer. Default false.
     */
    panFromPress?: boolean;
}
/** One input of the graph, for `gestureRelations` with other Jolt recognizers. */
export interface WebInteractionInput {
    readonly name: string;
    readonly kind: GraphInputKind;
}
export interface WebInteractionGraph extends WebInteraction {
    /** The current value of a named value or `input.channel`. */
    value(name: string): number;
    /** The current velocity of a named value or `input.channel`, per second. */
    velocity(name: string): number;
    /**
     * Move a drag value to `target`, within its bounds, with the value's own spring. A moving value
     * keeps its velocity unless `options.velocity` replaces it, and a value under a finger leaves
     * that finger.
     */
    to(name: string, target: number, options?: InteractionTargetOptions): void;
    /** A relation endpoint for one input; the graph itself stands for its only input of a kind. */
    input(name: string): WebInteractionInput;
    /** Frames the executor has stepped. */
    readonly frames: number;
    /** Events delivered to application code. */
    readonly events: number;
    /** Resolve the parameters again, keeping each dragged value where it is. */
    update(parameters: Readonly<Record<string, number>>): void;
}
type GraphHost = InteractionHost & Uses<'motionValue' | 'bind'>;
export declare function createInteractionGraph(document: MotionDocument, name: string, elements: Readonly<Record<string, HTMLElement>>, options: WebInteractionOptions, host: GraphHost): WebInteractionGraph;
export {};
//# sourceMappingURL=interaction-graph.d.ts.map