import { type StateMotion } from './web.js';
import { type Literal, type StaticCall } from './scan.js';
export type MotionKind = 'enter' | 'hover' | 'press' | 'inview';
export interface ElementMotionOptions {
    /** `animation-range` for in-view motion. Default `entry 0% cover 30%`. */
    inViewRange?: string;
    /**
     * In browsers without view timelines, load the Web core and play in-view motion when
     * the element scrolls in. Default true; false leaves those elements still.
     */
    runtimeFallback?: boolean;
    /** The module the in-view fallback loads. */
    fallbackModule?: string;
}
/** One declaration on an element, as a framework spells it. */
export interface Declaration<T> {
    kind: MotionKind;
    /** The parsed value, or the reason it is only known at runtime. */
    value: {
        value: Literal | undefined;
    } | string;
    /** Press values in the form of the framework adapters: `[values, { transition }]`. */
    options?: 'adapter';
    source: T;
}
export interface ElementPlan<T> {
    classes: string[];
    compiled: T[];
    failures: {
        source: T;
        kind: MotionKind;
        reason: string;
    }[];
    rules: [string, string][];
    fallbacks: [string, StaticCall][];
}
/** The animation of an entrance or in-view declaration. */
export declare function entrance(value: Literal | undefined): StaticCall;
/** Hover or press values with an optional transition: `[values, transition]`. */
export declare function state(value: Literal | undefined, fallback?: Record<string, Literal>): StateMotion;
/** Press values as the framework adapters take them: `[values, { transition }]`. */
export declare function adapterPress(value: Literal | undefined): StateMotion;
/**
 * Resolves the motion declared on one element to CSS: an entrance or in-view class, and
 * one class for hover and press feedback. Declarations that cannot compile are returned
 * as failures and keep their runtime binding.
 */
export declare function planElement<T>(declarations: readonly Declaration<T>[], options?: ElementMotionOptions): ElementPlan<T>;
/** The statement that loads the in-view fallback where view timelines are missing. */
export declare function fallbackStatement(fallbacks: ReadonlyMap<string, StaticCall>, options?: ElementMotionOptions): string;
export interface Edit {
    start: number;
    end: number;
    text: string;
}
export declare function applyEdits(source: string, edits: readonly Edit[]): string;
//# sourceMappingURL=element.d.ts.map