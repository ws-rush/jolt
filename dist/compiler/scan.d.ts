export type Literal = string | number | boolean | null | readonly Literal[] | {
    readonly [key: string]: Literal;
};
/** The arguments of an `animate()` call that are known during the build. */
export interface StaticCall {
    animation: string | Record<string, Literal>;
    options?: Record<string, Literal> | string;
}
/** The value of a JavaScript expression made only of literals, or undefined when it has code. */
export declare function parseLiteral(source: string): {
    value: Literal | undefined;
} | undefined;
/** Animation and options as `animate()` takes them, when both are literals. */
export declare function staticCall(animation: Literal | undefined, options?: Literal): StaticCall | undefined;
export interface Span {
    start: number;
    end: number;
}
export interface Call extends Span {
    /**
     * The callee: `animate`, or `object.animate` with the object's identifier. The object
     * is empty when it is a longer expression.
     */
    callee: Span & {
        object?: string;
        name: string;
    };
    args: (Span & {
        text: string;
    })[];
}
/**
 * Calls to `name(...)` and `object.name(...)` in JavaScript or TypeScript, outside of
 * strings, comments and regular expressions. Arguments are split at top-level commas.
 */
export declare function findCalls(source: string, names: ReadonlySet<string>): Call[];
/** The literal value of a call argument, when it has one. */
export declare function literalArgument(arg: {
    text: string;
} | undefined): {
    value: Literal | undefined;
} | undefined;
/** The top-level elements of an array literal's source, or undefined for anything else. */
export declare function elementsOf(text: string): string[] | undefined;
/**
 * `animate()` calls whose animation and options are literals, and the steps of
 * `sequence([...])` and `timeline([...])` that are, without their `at`.
 */
export declare function scriptStaticCalls(source: string): StaticCall[];
/**
 * `definePreset(name, preset)` calls whose name is a string and whose preset is a literal
 * or `createPreset()` with literal arguments.
 */
export declare function scriptPresets(source: string): Map<string, Record<string, Literal>>;
//# sourceMappingURL=scan.d.ts.map