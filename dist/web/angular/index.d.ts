import { type OnChanges, type OnDestroy } from '@angular/core';
import type { WebRuntime } from '../public.js';
import { type MotionSetup, type AnimateValue, type PressValue, type HoverValue } from '../frameworks/binding.js';
import * as i0 from "@angular/core";
export type { AnimateValue, PressValue, HoverValue, BindingOptions, MotionSetup, } from '../frameworks/binding.js';
export declare class JoltAnimateDirective implements OnDestroy {
    joltAnimate?: AnimateValue;
    joltRuntime?: WebRuntime;
    private readonly element;
    private binding?;
    private runtime?;
    private readonly render;
    ngOnDestroy(): void;
    static ɵfac: i0.ɵɵFactoryDeclaration<JoltAnimateDirective, never>;
    static ɵdir: i0.ɵɵDirectiveDeclaration<JoltAnimateDirective, "[joltAnimate]", never, { "joltAnimate": { "alias": "joltAnimate"; "required": false; }; "joltRuntime": { "alias": "joltRuntime"; "required": false; }; }, {}, never, never, true, never>;
}
export declare class JoltPressDirective implements OnDestroy {
    joltPress?: PressValue;
    joltRuntime?: WebRuntime;
    private readonly element;
    private binding?;
    private runtime?;
    private readonly render;
    ngOnDestroy(): void;
    static ɵfac: i0.ɵɵFactoryDeclaration<JoltPressDirective, never>;
    static ɵdir: i0.ɵɵDirectiveDeclaration<JoltPressDirective, "[joltPress]", never, { "joltPress": { "alias": "joltPress"; "required": false; }; "joltRuntime": { "alias": "joltRuntime"; "required": false; }; }, {}, never, never, true, never>;
}
/** Values while a mouse or pen hovers the element, as CSS `:hover` would apply them. */
export declare class JoltHoverDirective implements OnDestroy {
    joltHover?: HoverValue;
    joltRuntime?: WebRuntime;
    private readonly element;
    private binding?;
    private runtime?;
    private readonly render;
    ngOnDestroy(): void;
    static ɵfac: i0.ɵɵFactoryDeclaration<JoltHoverDirective, never>;
    static ɵdir: i0.ɵɵDirectiveDeclaration<JoltHoverDirective, "[joltHover]", never, { "joltHover": { "alias": "joltHover"; "required": false; }; "joltRuntime": { "alias": "joltRuntime"; "required": false; }; }, {}, never, never, true, never>;
}
/** Plays the animation once, when the element first scrolls into view. */
export declare class JoltInViewDirective implements OnDestroy {
    joltInView?: AnimateValue;
    joltRuntime?: WebRuntime;
    private readonly element;
    private binding?;
    private runtime?;
    private readonly render;
    ngOnDestroy(): void;
    static ɵfac: i0.ɵɵFactoryDeclaration<JoltInViewDirective, never>;
    static ɵdir: i0.ɵɵDirectiveDeclaration<JoltInViewDirective, "[joltInView]", never, { "joltInView": { "alias": "joltInView"; "required": false; }; "joltRuntime": { "alias": "joltRuntime"; "required": false; }; }, {}, never, never, true, never>;
}
/** Retain one DOM root through exit; Angular continues to own creation/destruction. */
export declare class JoltIfDirective implements OnChanges, OnDestroy {
    joltIf: boolean;
    joltIfEnter: AnimateValue;
    joltIfLeave: AnimateValue;
    joltIfRuntime?: WebRuntime;
    private readonly template;
    private readonly container;
    private view?;
    private binding?;
    private runtime?;
    private dirty;
    private leaving;
    private destroyed;
    private epoch;
    private readonly render;
    ngOnChanges(): void;
    private reconcile;
    ngOnDestroy(): void;
    static ɵfac: i0.ɵɵFactoryDeclaration<JoltIfDirective, never>;
    static ɵdir: i0.ɵɵDirectiveDeclaration<JoltIfDirective, "[joltIf]", never, { "joltIf": { "alias": "joltIf"; "required": false; }; "joltIfEnter": { "alias": "joltIfEnter"; "required": false; }; "joltIfLeave": { "alias": "joltIfLeave"; "required": false; }; "joltIfRuntime": { "alias": "joltIfRuntime"; "required": false; }; }, {}, never, never, true, never>;
}
/** Set up existing runtime resources after render, with transactional scope cleanup. */
export declare class JoltMotionDirective implements OnDestroy {
    joltMotion: MotionSetup;
    joltRuntime?: WebRuntime;
    private readonly element;
    private binding?;
    private runtime?;
    private readonly render;
    ngOnDestroy(): void;
    static ɵfac: i0.ɵɵFactoryDeclaration<JoltMotionDirective, never>;
    static ɵdir: i0.ɵɵDirectiveDeclaration<JoltMotionDirective, "[joltMotion]", never, { "joltMotion": { "alias": "joltMotion"; "required": true; }; "joltRuntime": { "alias": "joltRuntime"; "required": false; }; }, {}, never, never, true, never>;
}
//# sourceMappingURL=index.d.ts.map