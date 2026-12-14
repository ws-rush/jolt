import { type AfterViewInit, type OnChanges, type OnDestroy } from '@angular/core';
import { type AnimateValue, type PressValue } from '../frameworks/native-binding.js';
import * as i0 from "@angular/core";
export type { AnimateValue, PressValue } from '../frameworks/native-binding.js';
export declare class JoltAnimateDirective implements AfterViewInit, OnChanges, OnDestroy {
    joltAnimate?: AnimateValue;
    private readonly element;
    private binding?;
    ngAfterViewInit(): void;
    ngOnChanges(): void;
    ngOnDestroy(): void;
    static ɵfac: i0.ɵɵFactoryDeclaration<JoltAnimateDirective, never>;
    static ɵdir: i0.ɵɵDirectiveDeclaration<JoltAnimateDirective, "[joltAnimate]", never, { "joltAnimate": { "alias": "joltAnimate"; "required": false; }; }, {}, never, never, true, never>;
}
export declare class JoltPressDirective implements AfterViewInit, OnChanges, OnDestroy {
    joltPress?: PressValue;
    private readonly element;
    private binding?;
    ngAfterViewInit(): void;
    ngOnChanges(): void;
    ngOnDestroy(): void;
    static ɵfac: i0.ɵɵFactoryDeclaration<JoltPressDirective, never>;
    static ɵdir: i0.ɵɵDirectiveDeclaration<JoltPressDirective, "[joltPress]", never, { "joltPress": { "alias": "joltPress"; "required": false; }; }, {}, never, never, true, never>;
}
/** One native root. Keeps the embedded view alive until its owned exit completes. */
export declare class JoltIfDirective implements OnChanges, OnDestroy {
    joltIf: boolean;
    joltIfEnter: AnimateValue;
    joltIfLeave: AnimateValue;
    private readonly template;
    private readonly container;
    private readonly owned;
    private readonly scope;
    private view?;
    private root?;
    private epoch;
    private leaving;
    private destroyed;
    ngOnChanges(): void;
    private play;
    ngOnDestroy(): void;
    static ɵfac: i0.ɵɵFactoryDeclaration<JoltIfDirective, never>;
    static ɵdir: i0.ɵɵDirectiveDeclaration<JoltIfDirective, "[joltIf]", never, { "joltIf": { "alias": "joltIf"; "required": false; }; "joltIfEnter": { "alias": "joltIfEnter"; "required": false; }; "joltIfLeave": { "alias": "joltIfLeave"; "required": false; }; }, {}, never, never, true, never>;
}
//# sourceMappingURL=index.d.ts.map