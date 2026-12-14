import { type DescriptionPlatform, type MotionDocument } from './description.js';
/**
 * Wire format of a compiled interaction. Bump when the packed layout changes; every executor
 * rejects a program whose format it does not know. `benchmarks/interaction-program.md`
 * describes the layout.
 */
export declare const interactionFormat = 2;
/** Stands in for an open bound; the same limit native gestures use. */
export declare const interactionLimit = 1000000000;
declare const inputCodes: {
    readonly pan: 0;
    readonly press: 1;
    readonly pinch: 2;
    readonly rotate: 3;
};
/** The properties a graph binds. Transforms and opacity stay on the compositor everywhere. */
export declare const graphProperties: readonly ['x', 'y', 'scale', 'scaleX', 'scaleY', 'rotate', 'rotateX', 'rotateY', 'opacity'];
export type GraphProperty = Exclude<(typeof graphProperties)[number], 'scale'>;
export interface GraphMapping {
    input: number[];
    output: number[];
    clamp: boolean;
}
export interface GraphBinding {
    slot: number;
    property: GraphProperty;
    node: number;
    map: GraphMapping | null;
}
export type GraphInputKind = keyof typeof inputCodes;
export interface GraphInput {
    name: string;
    kind: GraphInputKind;
    /** The slot that receives touches: the pan handle, or the target. */
    slot: number;
    axis: 'x' | 'y' | 'both';
}
/** What an adapter needs to know about a drag value to move it or describe it. */
export interface GraphDrag {
    input: number;
    min: number;
    max: number;
    /** The resolved `release.snap` stops, in declaration order. */
    stops: number[];
}
/**
 * A graph ready to execute. `packed` is the numeric program every executor reads (Web, iOS
 * and Android). Slots, bindings and event names stay with the adapter that owns the views.
 */
export interface CompiledInteraction {
    packed: number[];
    slots: string[];
    inputs: GraphInput[];
    bindings: GraphBinding[];
    /** Event names; executors report the index. */
    events: string[];
    /** Node index of every named value and input channel. */
    values: Record<string, number>;
    /** Where each drag value's starting position sits in `packed`, by node index. */
    initials: Record<number, number>;
    /** Every drag value, by node index. Only these accept app-set targets. */
    drags: Record<number, GraphDrag>;
}
export interface CompileOptions {
    parameters?: Readonly<Record<string, number>>;
    platform?: DescriptionPlatform;
    /** Slow motion: springs keep their shape and play `timeScale` times slower. */
    timeScale?: number;
}
/**
 * Resolve an interaction of a validated document into the executor program. Throws when the
 * graph uses something the executors do not run (scroll inputs, color and layout bindings)
 * instead of silently dropping it.
 */
export declare function compileInteraction(document: MotionDocument, name: string, options?: CompileOptions): CompiledInteraction;
export {};
//# sourceMappingURL=interaction-graph.d.ts.map