import { type FrameworkMotionOptions, type FrameworkMotionResult } from './frameworks.js';
import { type Span } from './scan.js';
interface HtmlAttribute extends Span {
    name: string;
    value?: Span;
}
interface HtmlElement extends Span {
    name: string;
    nameEnd: number;
    attributes: HtmlAttribute[];
}
/** Start tags of an Angular template, skipping comments and interpolations. */
export declare function scanTemplate(text: string): HtmlElement[];
/**
 * Compiles Angular directives whose inputs are literals in inline component templates:
 * `[joltAnimate]`, `[joltPress]`, `[joltHover]` and `[joltInView]` from
 * `@rafaelaugusto/jolt/web/angular`. The bindings become classes, the module imports
 * the CSS, and directives the template no longer uses leave the component's imports.
 */
export declare function compileAngularMotion(source: string, filename: string, options?: FrameworkMotionOptions): FrameworkMotionResult | undefined;
export {};
//# sourceMappingURL=angular.d.ts.map