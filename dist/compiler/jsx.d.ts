import type { Span } from './scan.js';
export interface JsxAttribute extends Span {
    /** `className`, `use:animate`, or `...` for a spread. */
    name: string;
    /** A string value includes its quotes; an expression value excludes its braces. */
    value?: Span & {
        kind: 'string' | 'expression';
    };
}
export interface JsxTag extends Span {
    name: string;
    nameEnd: number;
    selfClosing: boolean;
    attributes: JsxAttribute[];
}
export interface JsxScan {
    /** Opening tags, in source order. */
    tags: JsxTag[];
    /** Text between tags, which is not JavaScript. */
    text: Span[];
    /** JavaScript blocks: function bodies, statements and object literals. */
    blocks: Span[];
}
/**
 * Opening tags of the JSX in a module, with the spans of their attributes, and the text
 * between tags. TypeScript generics that look like tags are left as code.
 */
export declare function scanJsx(source: string): JsxScan;
/**
 * The module with JSX text and attribute strings blanked out, offsets unchanged, so that
 * a JavaScript scanner does not read an apostrophe in a sentence as a string.
 */
export declare function maskJsx(source: string, scan: JsxScan): string;
/** The innermost block around a position. */
export declare function enclosingBlock(scan: JsxScan, at: number): Span | undefined;
//# sourceMappingURL=jsx.d.ts.map