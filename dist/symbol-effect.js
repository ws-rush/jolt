import { Image, ImageSource, isIOS } from '@nativescript/core';
import { toView } from './animate.js';
import { reducedMotion } from './config.js';
const running = new WeakMap();
const names = ['bounce', 'pulse', 'scale', 'variableColor'];
/**
 * Plays an iOS 17+ SF Symbol effect on a NativeScript Image.
 * Scale holds until stopped; replacements also update the Image's src.
 *
 * ```ts
 * symbolEffect(icon, 'bounce')
 * symbolEffect(icon, { replace: 'sys://heart.fill' })
 * ```
 */
export function symbolEffect(target, effect, options = {}) {
    const view = toView(target);
    if (!(view instanceof Image))
        throw new TypeError(process.env.NODE_ENV !== 'production' ? 'symbolEffect expects an Image.' : joltErrorCode("JRXICVY"));
    if (typeof effect === 'string'
        ? !names.includes(effect)
        : !effect ||
            typeof effect.replace !== 'string' ||
            !/^sys:\/\/[^\s/]+$/.test(effect.replace)) {
        throw new TypeError(process.env.NODE_ENV !== 'production' ? 'Expected a symbol effect name or { replace: "sys://name" }.' : joltErrorCode("JLAW7PJ"));
    }
    const speed = options.speed ?? 1;
    if (!Number.isFinite(speed) || speed <= 0)
        throw new RangeError(process.env.NODE_ENV !== 'production' ? 'Symbol effect speed must be a positive finite number.' : joltErrorCode("JPIYRHV"));
    if (options.repeat !== undefined && typeof options.repeat !== 'boolean')
        throw new TypeError(process.env.NODE_ENV !== 'production' ? 'Symbol effect repeat must be a boolean.' : joltErrorCode("JSI565U"));
    if (options.repeat && (typeof effect !== 'string' || effect === 'scale'))
        throw new TypeError(process.env.NODE_ENV !== 'production' ? 'Only bounce, pulse and variableColor can repeat.' : joltErrorCode("JDM6CW5"));
    return new SymbolAnimation(view, effect, speed, options.repeat ?? false);
}
class SymbolAnimation {
    view;
    effect;
    speed;
    repeat;
    finished;
    resolve;
    settled = false;
    started = false;
    changingSource = false;
    waitingForLoad;
    native;
    nativeEffect;
    replacement;
    constructor(view, effect, speed, repeat) {
        this.view = view;
        this.effect = effect;
        this.speed = speed;
        this.repeat = repeat;
        this.finished = new Promise((resolve) => (this.resolve = resolve));
        this.waitingForLoad = !view.isLoaded;
        running.get(view)?.stop();
        running.set(view, this);
        view.on('unloaded', this.stop);
        view.on('srcChange', this.sourceChanged);
        view.on('imageSourceChange', this.imageChanged);
        view.on('loaded', this.loaded);
        view.on('isLoadingChange', this.start);
        this.start();
    }
    then(onfulfilled, onrejected) {
        return this.finished.then(onfulfilled, onrejected);
    }
    stop = () => this.end(false, true);
    sourceChanged = () => {
        if (!this.changingSource)
            this.stop();
    };
    imageChanged = () => {
        if (this.changingSource)
            return;
        if (this.started)
            this.stop();
        else
            this.start();
    };
    loaded = () => {
        this.waitingForLoad = false;
        this.start();
    };
    start = () => {
        if (this.settled || this.started)
            return;
        if (!isIOS)
            return this.end(false);
        const { view, effect } = this;
        // isLoaded becomes true before NativeScript resumes native property updates.
        // Wait for the loaded event so intermediate image resets don't start playback.
        if (this.waitingForLoad ||
            !view.isLoaded ||
            !view.nativeViewProtected ||
            view.isLoading)
            return;
        this.started = true;
        const native = (this.native = view.nativeViewProtected);
        const reduced = reducedMotion();
        if (typeof effect !== 'string') {
            // Resolve first so a symbol absent on this OS doesn't clear the current image.
            if (!ImageSource.fromSystemImageSync(effect.replace.slice(6))?.ios)
                return this.end(false);
            const previous = native.image;
            const loadMode = view.loadMode;
            this.changingSource = true;
            try {
                // Let NativeScript update its source, tint, configuration and pending loads.
                // Both assignments happen in this turn, before UIKit draws the next frame.
                view.loadMode = 'sync';
                view.src = effect.replace;
            }
            finally {
                view.loadMode = loadMode;
                this.changingSource = false;
            }
            // A source-change listener may have started another effect or changed the src.
            if (this.settled)
                return;
            if (view.src !== effect.replace)
                return this.end(false);
            const image = native.image;
            if (!image)
                return this.end(false);
            if (reduced ||
                !previous?.symbolImage ||
                !native.respondsToSelector('setSymbolImage:withContentTransition:options:completion:'))
                return this.end(true);
            this.replacement = image;
            native.image = previous;
            native.setSymbolImageWithContentTransitionOptionsCompletion(image, NSSymbolReplaceContentTransition.transition(), this.options(), this.completed);
            return;
        }
        if (reduced ||
            !native.image?.symbolImage ||
            !native.respondsToSelector('addSymbolEffect:options:animated:completion:'))
            return this.end(false);
        this.nativeEffect = nativeSymbolEffect(effect);
        native.addSymbolEffectOptionsAnimatedCompletion(this.nativeEffect, this.options(), true, this.completed);
    };
    options() {
        const options = this.repeat
            ? NSSymbolEffectOptions.optionsWithRepeating()
            : NSSymbolEffectOptions.optionsWithNonRepeating();
        return options.optionsWithSpeed(this.speed);
    }
    completed = (context) => {
        // Scale's entrance can complete while the effect is still holding its state.
        if (context.finished && (this.effect === 'scale' || this.repeat))
            return;
        this.end(context.finished);
    };
    end(finished, remove = false) {
        if (this.settled)
            return;
        this.settled = true;
        const { view, native, nativeEffect, replacement } = this;
        view.off('loaded', this.loaded);
        view.off('isLoadingChange', this.start);
        view.off('unloaded', this.stop);
        view.off('srcChange', this.sourceChanged);
        view.off('imageSourceChange', this.imageChanged);
        if (running.get(view) === this)
            running.delete(view);
        if (remove && native) {
            if (nativeEffect)
                native.removeSymbolEffectOfType(nativeEffect);
            // Content transitions have no removal API. Keep the destination icon.
            if (replacement && native.image === replacement) {
                native.image = null;
                native.image = replacement;
            }
        }
        this.native = undefined;
        this.nativeEffect = undefined;
        this.replacement = undefined;
        this.resolve(finished);
    }
}
function nativeSymbolEffect(effect) {
    if (effect === 'bounce')
        return NSSymbolBounceEffect.effect();
    if (effect === 'pulse')
        return NSSymbolPulseEffect.effect();
    if (effect === 'scale')
        return NSSymbolScaleEffect.effect();
    return NSSymbolVariableColorEffect.effect();
}
import { errorCode as joltErrorCode } from './core/error-code.js'
//# sourceMappingURL=symbol-effect.js.map