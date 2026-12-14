import { Color, GridLayout, View, isIOS } from '@nativescript/core';
import { parseColor } from '../color.js';
/** Runtime capability, including the NativeScript metadata built into the app. */
export function supportsLiquidGlass() {
    return (isIOS &&
        parseInt(UIDevice.currentDevice.systemVersion, 10) >= 26 &&
        typeof UIGlassEffect !== 'undefined' &&
        typeof UIGlassContainerEffect !== 'undefined');
}
function bounded(value, name, maximum) {
    const number = typeof value === 'string' && value.trim() ? Number(value) : value;
    if (typeof number !== 'number' ||
        !Number.isFinite(number) ||
        number < 0 ||
        number > maximum)
        throw new RangeError(process.env.NODE_ENV !== 'production' ? `${name} must be within 0..${maximum}.` : joltErrorCode("JBT6JFI"));
    return number;
}
/** Shared native child routing. UIKit effect content belongs inside contentView. */
class GlassLayout extends GridLayout {
    materialUnloaded = false;
    get materialView() {
        return isIOS && !this.materialUnloaded
            ? this.nativeViewProtected
            : undefined;
    }
    createNativeView() {
        return isIOS
            ? UIVisualEffectView.alloc().initWithEffect(null)
            : super.createNativeView();
    }
    initNativeView() {
        super.initNativeView();
        this.configureMaterial();
    }
    onLoaded() {
        this.materialUnloaded = false;
        super.onLoaded();
        this.configureMaterial();
    }
    onUnloaded() {
        this.materialUnloaded = true;
        if (isIOS && this.nativeViewProtected)
            this.nativeViewProtected.effect = null;
        super.onUnloaded();
    }
    disposeNativeView() {
        this.materialUnloaded = true;
        if (isIOS && this.nativeViewProtected)
            this.nativeViewProtected.effect = null;
        super.disposeNativeView();
    }
    _addViewToNativeVisualTree(child, atIndex) {
        if (!isIOS)
            return super._addViewToNativeVisualTree(child, atIndex);
        View.prototype._addViewToNativeVisualTree.call(this, child, atIndex);
        const parent = this.nativeViewProtected
            ?.contentView;
        const native = child.nativeViewProtected;
        if (!parent || !native)
            return false;
        const index = Math.max(0, Math.min(atIndex ?? parent.subviews.count, parent.subviews.count));
        parent.insertSubviewAtIndex(native, index);
        const shadow = native
            .outerShadowContainerLayer;
        if (shadow && !shadow.superlayer)
            parent.layer.insertSublayerBelow(shadow, native.layer);
        return true;
    }
    _removeViewFromNativeVisualTree(child) {
        if (!isIOS) {
            super._removeViewFromNativeVisualTree(child);
            return;
        }
        View.prototype._removeViewFromNativeVisualTree.call(this, child);
        const native = child.nativeViewProtected;
        native?.outerShadowContainerLayer?.removeFromSuperlayer();
        native?.removeFromSuperview();
    }
}
/** GridLayout whose direct GlassView children share the native iOS 26 glass renderer. */
export class GlassContainer extends GlassLayout {
    spacing = 16;
    /** Distance in DIPs at which nearby native glass elements begin to blend. */
    get glassSpacing() {
        return this.spacing;
    }
    set glassSpacing(value) {
        this.spacing = bounded(value, 'glassSpacing', 200);
        this.configureMaterial();
    }
    get glassBackend() {
        return supportsLiquidGlass() ? 'liquid-glass' : 'none';
    }
    configureMaterial() {
        const view = this.materialView;
        if (!view)
            return;
        if (supportsLiquidGlass()) {
            const effect = UIGlassContainerEffect.new();
            effect.spacing = this.spacing;
            view.effect = effect;
        }
        else
            view.effect = null;
    }
}
/** A regular NativeScript GridLayout with native glass behind its content. */
export class GlassView extends GlassLayout {
    materialStyle = 'regular';
    fallback = 'blur';
    radius = 'capsule';
    tint;
    interactive = false;
    get glassStyle() {
        return this.materialStyle;
    }
    set glassStyle(value) {
        if (!['regular', 'clear'].includes(value))
            throw new TypeError(process.env.NODE_ENV !== 'production' ? 'glassStyle must be regular or clear.' : joltErrorCode("JFRSQS4"));
        this.materialStyle = value;
        this.configureMaterial();
    }
    get glassFallback() {
        return this.fallback;
    }
    set glassFallback(value) {
        if (!['blur', 'none'].includes(value))
            throw new TypeError(process.env.NODE_ENV !== 'production' ? 'glassFallback must be blur or none.' : joltErrorCode("J1JBJ5L"));
        this.fallback = value;
        this.configureMaterial();
    }
    get glassRadius() {
        return this.radius;
    }
    set glassRadius(value) {
        this.radius = value === 'capsule' ? value : bounded(value, 'glassRadius', 1000);
        this.configureMaterial();
    }
    get glassTint() {
        return this.tint;
    }
    set glassTint(value) {
        this.tint = value == null ? undefined : parseColor(value);
        this.configureMaterial();
    }
    get glassInteractive() {
        return this.interactive;
    }
    set glassInteractive(value) {
        if (![true, false, 'true', 'false'].includes(value))
            throw new TypeError(process.env.NODE_ENV !== 'production' ? 'glassInteractive must be boolean.' : joltErrorCode("JVHPKE3"));
        this.interactive = value === true || value === 'true';
        this.configureMaterial();
    }
    get glassBackend() {
        return supportsLiquidGlass()
            ? 'liquid-glass'
            : isIOS && this.fallback === 'blur'
                ? 'blur'
                : 'none';
    }
    configureMaterial() {
        const view = this.materialView;
        if (!view)
            return;
        if (supportsLiquidGlass()) {
            const effect = UIGlassEffect.effectWithStyle(this.materialStyle === 'clear' ? 1 /* clear */ : 0 /* regular */);
            effect.interactive = this.interactive;
            effect.tintColor = this.tint === undefined ? null : new Color(this.tint).ios;
            view.effect = effect;
            view.cornerConfiguration =
                this.radius === 'capsule'
                    ? UICornerConfiguration.capsuleConfiguration()
                    : UICornerConfiguration.configurationWithUniformRadius(UICornerRadius.fixedRadius(this.radius));
        }
        else {
            view.effect =
                this.fallback === 'blur'
                    ? UIBlurEffect.effectWithStyle(6 /* system material */)
                    : null;
            this.updateFallbackCorners();
        }
    }
    updateFallbackCorners() {
        if (!isIOS || supportsLiquidGlass() || !this.nativeViewProtected)
            return;
        const view = this.nativeViewProtected;
        view.layer.cornerRadius =
            this.radius === 'capsule'
                ? Math.min(view.bounds.size.width, view.bounds.size.height) / 2
                : this.radius;
        view.clipsToBounds = true;
    }
    _redrawNativeBackground(value) {
        super._redrawNativeBackground(value);
        // Core redraws CSS corners after onLayout; restore the material's own shape.
        this.updateFallbackCorners();
    }
    onLayout(left, top, right, bottom) {
        super.onLayout(left, top, right, bottom);
        this.updateFallbackCorners();
    }
}
import { errorCode as joltErrorCode } from '../core/error-code.js'
//# sourceMappingURL=index.js.map