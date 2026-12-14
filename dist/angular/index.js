import { Directive, ElementRef, Input, TemplateRef, ViewContainerRef, inject, } from '@angular/core';
import { animate, toView } from '../animate.js';
import { scopeOwnership } from '../scope-ownership.js';
import { getPreset } from '../presets.js';
import { animateBinding, pressBinding, } from '../frameworks/native-binding.js';
import * as i0 from "@angular/core";
export class JoltAnimateDirective {
    joltAnimate;
    element = inject(ElementRef);
    binding;
    ngAfterViewInit() {
        this.binding = animateBinding(this.element, this.joltAnimate);
    }
    ngOnChanges() {
        this.binding?.update(this.joltAnimate);
    }
    ngOnDestroy() {
        this.binding?.destroy();
    }
    static ɵfac = i0.ɵɵngDeclareFactory({ minVersion: "12.0.0", version: "22.2.4", ngImport: i0, type: JoltAnimateDirective, deps: [], target: i0.ɵɵFactoryTarget.Directive });
    static ɵdir = i0.ɵɵngDeclareDirective({ minVersion: "14.0.0", version: "22.2.4", type: JoltAnimateDirective, isStandalone: true, selector: "[joltAnimate]", inputs: { joltAnimate: "joltAnimate" }, usesOnChanges: true, ngImport: i0 });
}
i0.ɵɵngDeclareClassMetadata({ minVersion: "12.0.0", version: "22.2.4", ngImport: i0, type: JoltAnimateDirective, decorators: [{
            type: Directive,
            args: [{ selector: '[joltAnimate]', standalone: true }]
        }], propDecorators: { joltAnimate: [{
                type: Input
            }] } });
export class JoltPressDirective {
    joltPress;
    element = inject(ElementRef);
    binding;
    ngAfterViewInit() {
        this.binding = pressBinding(this.element, this.joltPress);
    }
    ngOnChanges() {
        this.binding?.update(this.joltPress);
    }
    ngOnDestroy() {
        this.binding?.destroy();
    }
    static ɵfac = i0.ɵɵngDeclareFactory({ minVersion: "12.0.0", version: "22.2.4", ngImport: i0, type: JoltPressDirective, deps: [], target: i0.ɵɵFactoryTarget.Directive });
    static ɵdir = i0.ɵɵngDeclareDirective({ minVersion: "14.0.0", version: "22.2.4", type: JoltPressDirective, isStandalone: true, selector: "[joltPress]", inputs: { joltPress: "joltPress" }, usesOnChanges: true, ngImport: i0 });
}
i0.ɵɵngDeclareClassMetadata({ minVersion: "12.0.0", version: "22.2.4", ngImport: i0, type: JoltPressDirective, decorators: [{
            type: Directive,
            args: [{ selector: '[joltPress]', standalone: true }]
        }], propDecorators: { joltPress: [{
                type: Input
            }] } });
/** One native root. Keeps the embedded view alive until its owned exit completes. */
export class JoltIfDirective {
    joltIf = false;
    joltIfEnter = 'fadeIn';
    joltIfLeave = 'fadeOut';
    template = inject((TemplateRef));
    container = inject(ViewContainerRef);
    owned = scopeOwnership();
    scope = this.owned[0];
    view;
    root;
    epoch = 0;
    leaving = false;
    destroyed = false;
    ngOnChanges() {
        if (this.destroyed)
            return;
        const epoch = ++this.epoch;
        if (this.joltIf) {
            const interrupted = this.leaving;
            this.leaving = false;
            if (!this.view) {
                this.view = this.container.createEmbeddedView(this.template);
                this.view.detectChanges();
                const roots = [];
                for (const node of this.view.rootNodes) {
                    try {
                        roots.push(toView(node));
                    }
                    catch {
                        /* Angular anchor/comment nodes are not views. */
                    }
                }
                if (roots.length !== 1) {
                    this.container.clear();
                    this.view = undefined;
                    throw new Error(process.env.NODE_ENV !== 'production' ? 'joltIf requires exactly one NativeScript root view; wrap siblings in a layout.' : joltErrorCode("JGCXC3E"));
                }
                this.root = roots[0];
            }
            else if (!interrupted)
                return;
            this.play(this.joltIfEnter, interrupted);
        }
        else if (this.view) {
            this.leaving = true;
            const animation = this.play(this.joltIfLeave, true);
            void animation.finished.then((completed) => {
                if (completed && !this.destroyed && this.epoch === epoch && !this.joltIf) {
                    this.scope.reset();
                    this.container.clear();
                    this.view = undefined;
                    this.root = undefined;
                    this.leaving = false;
                }
            });
        }
    }
    play(value, interrupted) {
        const [animation, options] = Array.isArray(value) ? value : [value, undefined];
        const preset = typeof animation === 'string' ? getPreset(animation) : undefined;
        let frames = preset?.keyframes ?? animation;
        if (interrupted) {
            // Explicit preset starts must not snap an in-flight enter/exit to an endpoint.
            frames = Object.fromEntries(Object.entries(frames).map(([key, values]) => [
                key,
                Array.isArray(values) ? [null, ...values.slice(1)] : values,
            ]));
        }
        const root = this.root;
        const [, startOwned] = this.owned;
        return startOwned(() => animate(root, frames, options ?? preset?.transition));
    }
    ngOnDestroy() {
        this.destroyed = true;
        this.epoch++;
        this.scope.dispose();
        this.container.clear();
        this.view = undefined;
        this.root = undefined;
    }
    static ɵfac = i0.ɵɵngDeclareFactory({ minVersion: "12.0.0", version: "22.2.4", ngImport: i0, type: JoltIfDirective, deps: [], target: i0.ɵɵFactoryTarget.Directive });
    static ɵdir = i0.ɵɵngDeclareDirective({ minVersion: "14.0.0", version: "22.2.4", type: JoltIfDirective, isStandalone: true, selector: "[joltIf]", inputs: { joltIf: "joltIf", joltIfEnter: "joltIfEnter", joltIfLeave: "joltIfLeave" }, usesOnChanges: true, ngImport: i0 });
}
i0.ɵɵngDeclareClassMetadata({ minVersion: "12.0.0", version: "22.2.4", ngImport: i0, type: JoltIfDirective, decorators: [{
            type: Directive,
            args: [{ selector: '[joltIf]', standalone: true }]
        }], propDecorators: { joltIf: [{
                type: Input
            }], joltIfEnter: [{
                type: Input
            }], joltIfLeave: [{
                type: Input
            }] } });
import { errorCode as joltErrorCode } from '../core/error-code.js'
//# sourceMappingURL=index.js.map