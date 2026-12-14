import { Directive, ElementRef, Input, TemplateRef, ViewContainerRef, afterEveryRender, inject, } from '@angular/core';
import { animateBinding, fromCurrent, motionBinding, pressBinding, hoverBinding, inViewBinding, } from '../frameworks/binding.js';
import * as i0 from "@angular/core";
export class JoltAnimateDirective {
    joltAnimate;
    joltRuntime;
    element = inject(ElementRef);
    binding;
    runtime;
    render = afterEveryRender(() => {
        if (this.binding && (this.runtime !== this.joltRuntime || this.binding.disposed)) {
            this.binding.destroy();
            this.binding = undefined;
        }
        if (!this.binding) {
            this.runtime = this.joltRuntime;
            this.binding = animateBinding(this.element.nativeElement, this.joltAnimate, {
                runtime: this.runtime,
            });
        }
        else
            this.binding.update(this.joltAnimate);
    });
    ngOnDestroy() {
        this.render.destroy();
        this.binding?.destroy();
    }
    static ɵfac = i0.ɵɵngDeclareFactory({ minVersion: "12.0.0", version: "22.2.4", ngImport: i0, type: JoltAnimateDirective, deps: [], target: i0.ɵɵFactoryTarget.Directive });
    static ɵdir = i0.ɵɵngDeclareDirective({ minVersion: "14.0.0", version: "22.2.4", type: JoltAnimateDirective, isStandalone: true, selector: "[joltAnimate]", inputs: { joltAnimate: "joltAnimate", joltRuntime: "joltRuntime" }, ngImport: i0 });
}
i0.ɵɵngDeclareClassMetadata({ minVersion: "12.0.0", version: "22.2.4", ngImport: i0, type: JoltAnimateDirective, decorators: [{
            type: Directive,
            args: [{ selector: '[joltAnimate]', standalone: true }]
        }], propDecorators: { joltAnimate: [{
                type: Input
            }], joltRuntime: [{
                type: Input
            }] } });
export class JoltPressDirective {
    joltPress;
    joltRuntime;
    element = inject(ElementRef);
    binding;
    runtime;
    render = afterEveryRender(() => {
        if (this.binding && (this.runtime !== this.joltRuntime || this.binding.disposed)) {
            this.binding.destroy();
            this.binding = undefined;
        }
        if (!this.binding) {
            this.runtime = this.joltRuntime;
            this.binding = pressBinding(this.element.nativeElement, this.joltPress, {
                runtime: this.runtime,
            });
        }
        else
            this.binding.update(this.joltPress);
    });
    ngOnDestroy() {
        this.render.destroy();
        this.binding?.destroy();
    }
    static ɵfac = i0.ɵɵngDeclareFactory({ minVersion: "12.0.0", version: "22.2.4", ngImport: i0, type: JoltPressDirective, deps: [], target: i0.ɵɵFactoryTarget.Directive });
    static ɵdir = i0.ɵɵngDeclareDirective({ minVersion: "14.0.0", version: "22.2.4", type: JoltPressDirective, isStandalone: true, selector: "[joltPress]", inputs: { joltPress: "joltPress", joltRuntime: "joltRuntime" }, ngImport: i0 });
}
i0.ɵɵngDeclareClassMetadata({ minVersion: "12.0.0", version: "22.2.4", ngImport: i0, type: JoltPressDirective, decorators: [{
            type: Directive,
            args: [{ selector: '[joltPress]', standalone: true }]
        }], propDecorators: { joltPress: [{
                type: Input
            }], joltRuntime: [{
                type: Input
            }] } });
/** Values while a mouse or pen hovers the element, as CSS `:hover` would apply them. */
export class JoltHoverDirective {
    joltHover;
    joltRuntime;
    element = inject(ElementRef);
    binding;
    runtime;
    render = afterEveryRender(() => {
        if (this.binding && (this.runtime !== this.joltRuntime || this.binding.disposed)) {
            this.binding.destroy();
            this.binding = undefined;
        }
        if (!this.binding) {
            this.runtime = this.joltRuntime;
            this.binding = hoverBinding(this.element.nativeElement, this.joltHover, {
                runtime: this.runtime,
            });
        }
        else
            this.binding.update(this.joltHover);
    });
    ngOnDestroy() {
        this.render.destroy();
        this.binding?.destroy();
    }
    static ɵfac = i0.ɵɵngDeclareFactory({ minVersion: "12.0.0", version: "22.2.4", ngImport: i0, type: JoltHoverDirective, deps: [], target: i0.ɵɵFactoryTarget.Directive });
    static ɵdir = i0.ɵɵngDeclareDirective({ minVersion: "14.0.0", version: "22.2.4", type: JoltHoverDirective, isStandalone: true, selector: "[joltHover]", inputs: { joltHover: "joltHover", joltRuntime: "joltRuntime" }, ngImport: i0 });
}
i0.ɵɵngDeclareClassMetadata({ minVersion: "12.0.0", version: "22.2.4", ngImport: i0, type: JoltHoverDirective, decorators: [{
            type: Directive,
            args: [{ selector: '[joltHover]', standalone: true }]
        }], propDecorators: { joltHover: [{
                type: Input
            }], joltRuntime: [{
                type: Input
            }] } });
/** Plays the animation once, when the element first scrolls into view. */
export class JoltInViewDirective {
    joltInView;
    joltRuntime;
    element = inject(ElementRef);
    binding;
    runtime;
    render = afterEveryRender(() => {
        if (this.binding && (this.runtime !== this.joltRuntime || this.binding.disposed)) {
            this.binding.destroy();
            this.binding = undefined;
        }
        if (!this.binding) {
            this.runtime = this.joltRuntime;
            this.binding = inViewBinding(this.element.nativeElement, this.joltInView, {
                runtime: this.runtime,
            });
        }
        else
            this.binding.update(this.joltInView);
    });
    ngOnDestroy() {
        this.render.destroy();
        this.binding?.destroy();
    }
    static ɵfac = i0.ɵɵngDeclareFactory({ minVersion: "12.0.0", version: "22.2.4", ngImport: i0, type: JoltInViewDirective, deps: [], target: i0.ɵɵFactoryTarget.Directive });
    static ɵdir = i0.ɵɵngDeclareDirective({ minVersion: "14.0.0", version: "22.2.4", type: JoltInViewDirective, isStandalone: true, selector: "[joltInView]", inputs: { joltInView: "joltInView", joltRuntime: "joltRuntime" }, ngImport: i0 });
}
i0.ɵɵngDeclareClassMetadata({ minVersion: "12.0.0", version: "22.2.4", ngImport: i0, type: JoltInViewDirective, decorators: [{
            type: Directive,
            args: [{ selector: '[joltInView]', standalone: true }]
        }], propDecorators: { joltInView: [{
                type: Input
            }], joltRuntime: [{
                type: Input
            }] } });
/** Retain one DOM root through exit; Angular continues to own creation/destruction. */
export class JoltIfDirective {
    joltIf = false;
    joltIfEnter = 'fadeIn';
    joltIfLeave = 'fadeOut';
    joltIfRuntime;
    template = inject((TemplateRef));
    container = inject(ViewContainerRef);
    view;
    binding;
    runtime;
    dirty = false;
    leaving = false;
    destroyed = false;
    epoch = 0;
    render = afterEveryRender(() => this.reconcile());
    ngOnChanges() {
        if (this.destroyed)
            return;
        this.epoch++;
        this.dirty = true;
        // Structural rendering also happens on the server. DOM animation waits for render.
        if (this.joltIf && !this.view)
            this.view = this.container.createEmbeddedView(this.template);
    }
    reconcile() {
        if (!this.dirty || this.destroyed || !this.view)
            return;
        this.dirty = false;
        const roots = this.view.rootNodes.filter((node) => node.nodeType === 1);
        if (roots.length !== 1 ||
            !(roots[0] instanceof roots[0].ownerDocument.defaultView.HTMLElement))
            throw new Error(process.env.NODE_ENV !== 'production' ? 'joltIf requires exactly one HTML root; wrap sibling roots.' : joltErrorCode("JTKFO6E"));
        if (!this.binding || this.runtime !== this.joltIfRuntime) {
            this.binding?.destroy();
            this.runtime = this.joltIfRuntime;
            this.binding = animateBinding(roots[0], undefined, { runtime: this.runtime });
        }
        const epoch = this.epoch, interrupted = this.leaving || !this.joltIf;
        this.leaving = !this.joltIf;
        const input = this.joltIf ? this.joltIfEnter : this.joltIfLeave;
        const value = interrupted ? fromCurrent(input) : input;
        const animation = this.binding.update(value, true);
        if (!this.joltIf && animation)
            void animation.finished.then((completed) => {
                if (!completed || this.destroyed || this.epoch !== epoch || this.joltIf)
                    return;
                this.binding?.destroy();
                this.binding = undefined;
                this.container.clear();
                this.view = undefined;
                this.leaving = false;
            });
    }
    ngOnDestroy() {
        this.destroyed = true;
        this.epoch++;
        this.render.destroy();
        this.binding?.destroy();
        this.container.clear();
        this.binding = undefined;
        this.view = undefined;
    }
    static ɵfac = i0.ɵɵngDeclareFactory({ minVersion: "12.0.0", version: "22.2.4", ngImport: i0, type: JoltIfDirective, deps: [], target: i0.ɵɵFactoryTarget.Directive });
    static ɵdir = i0.ɵɵngDeclareDirective({ minVersion: "14.0.0", version: "22.2.4", type: JoltIfDirective, isStandalone: true, selector: "[joltIf]", inputs: { joltIf: "joltIf", joltIfEnter: "joltIfEnter", joltIfLeave: "joltIfLeave", joltIfRuntime: "joltIfRuntime" }, usesOnChanges: true, ngImport: i0 });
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
            }], joltIfRuntime: [{
                type: Input
            }] } });
/** Set up existing runtime resources after render, with transactional scope cleanup. */
export class JoltMotionDirective {
    joltMotion;
    joltRuntime;
    element = inject(ElementRef);
    binding;
    runtime;
    render = afterEveryRender(() => {
        if (this.binding && (this.runtime !== this.joltRuntime || this.binding.disposed)) {
            this.binding.destroy();
            this.binding = undefined;
        }
        if (!this.binding) {
            this.runtime = this.joltRuntime;
            this.binding = motionBinding(this.element.nativeElement, this.joltMotion, {
                runtime: this.runtime,
            });
        }
        else
            this.binding.update(this.joltMotion);
    });
    ngOnDestroy() {
        this.render.destroy();
        this.binding?.destroy();
    }
    static ɵfac = i0.ɵɵngDeclareFactory({ minVersion: "12.0.0", version: "22.2.4", ngImport: i0, type: JoltMotionDirective, deps: [], target: i0.ɵɵFactoryTarget.Directive });
    static ɵdir = i0.ɵɵngDeclareDirective({ minVersion: "14.0.0", version: "22.2.4", type: JoltMotionDirective, isStandalone: true, selector: "[joltMotion]", inputs: { joltMotion: "joltMotion", joltRuntime: "joltRuntime" }, ngImport: i0 });
}
i0.ɵɵngDeclareClassMetadata({ minVersion: "12.0.0", version: "22.2.4", ngImport: i0, type: JoltMotionDirective, decorators: [{
            type: Directive,
            args: [{ selector: '[joltMotion]', standalone: true }]
        }], propDecorators: { joltMotion: [{
                type: Input,
                args: [{ required: true }]
            }], joltRuntime: [{
                type: Input
            }] } });
import { errorCode as joltErrorCode } from '../../core/error-code.js'
//# sourceMappingURL=index.js.map