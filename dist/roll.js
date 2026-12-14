import { Application, Label, isAndroid, isIOS } from '@nativescript/core';
import { layout } from '@nativescript/core/utils/layout-helper';
import { toView } from './animate.js';
import { holdLayer, releaseLayer } from './effect-handle.js';
import { reducedMotion } from './config.js';
import { completion, forgetCompletion, watchLabel } from './label.js';
import { diffFromEnd } from './roll-diff.js';
import { textLayer } from './text-layout.js';
import { createTrack } from './track.js';
import { resolveTransition } from './transition.js';
const running = new WeakMap();
const lastValues = new WeakMap();
const MAX_POSITIONS = 256;
const directions = ['auto', 'up', 'down'];
const paintKeys = () => [
    NSForegroundColorAttributeName,
    NSStrokeColorAttributeName,
    NSUnderlineColorAttributeName,
    NSStrikethroughColorAttributeName,
    NSShadowAttributeName,
];
// CoreText layout features: kNumberSpacingType and kMonospacedNumbersSelector.
const NUMBER_SPACING = 6;
const MONOSPACED_NUMBERS = 0;
/**
 * Changes a Label's text and rolls the digits that differ, each one sliding
 * out while its replacement slides in. The label holds the final text from the
 * start; only the drawing moves.
 *
 * ```ts
 * rollTo(balance, 1249.9, { format: (n) => n.toFixed(2) })
 * ```
 */
export function rollTo(target, value, options = {}) {
    const config = resolveOptions(options);
    const view = toView(target);
    if (!(view instanceof Label))
        throw new TypeError(process.env.NODE_ENV !== 'production' ? 'Expected a NativeScript Label.' : joltErrorCode("JQIJEKE"));
    const text = typeof value === 'string' ? value : (options.format ?? String)(value);
    if (typeof text !== 'string')
        throw new TypeError(process.env.NODE_ENV !== 'production' ? 'Roll format must return a string.' : joltErrorCode("J5G5WZI"));
    running.get(view)?.stop();
    const previous = currentText(view);
    const direction = resolveDirection(options.direction, view, value, previous);
    if (typeof value === 'number')
        lastValues.set(view, value);
    else
        lastValues.delete(view);
    if (view.formattedText)
        view.formattedText = undefined;
    view.text = text;
    return new RollAnimation(view, previous, text, { ...config, direction });
}
function resolveOptions(options) {
    const duration = options.duration ?? 600;
    const bounce = options.bounce ?? 0.2;
    const stagger = options.stagger ?? 0;
    const delay = options.delay ?? 0;
    if (!Number.isFinite(duration) || duration <= 0)
        throw new RangeError(process.env.NODE_ENV !== 'production' ? 'Roll duration must be a positive finite number.' : joltErrorCode("JF7UAYC"));
    if (!Number.isFinite(bounce) || bounce < -1 || bounce > 1)
        throw new RangeError(process.env.NODE_ENV !== 'production' ? 'Roll bounce must be between -1 and 1.' : joltErrorCode("J722LNE"));
    if (!Number.isFinite(stagger) || stagger < 0)
        throw new RangeError(process.env.NODE_ENV !== 'production' ? 'Roll stagger must be a nonnegative finite number.' : joltErrorCode("JC76YN6"));
    if (!Number.isFinite(delay) || delay < 0)
        throw new RangeError(process.env.NODE_ENV !== 'production' ? 'Roll delay must be a nonnegative finite number.' : joltErrorCode("JVE39DE"));
    if (options.direction !== undefined && !directions.includes(options.direction))
        throw new TypeError(process.env.NODE_ENV !== 'production' ? 'Roll direction must be auto, up or down.' : joltErrorCode("JI4WDGG"));
    if (options.format !== undefined && typeof options.format !== 'function')
        throw new TypeError(process.env.NODE_ENV !== 'production' ? 'Roll format must be a function.' : joltErrorCode("JNO34UQ"));
    return { duration, bounce, stagger, delay, tabular: options.tabular ?? true };
}
function resolveDirection(option, view, value, previous) {
    if (option === 'up')
        return 1;
    if (option === 'down')
        return -1;
    if (typeof value !== 'number')
        return 1;
    const before = lastValues.get(view) ?? Number(previous);
    return Number.isFinite(before) && value < before ? -1 : 1;
}
function currentText(view) {
    const native = view.nativeViewProtected;
    if (isIOS && native instanceof UILabel)
        return native.attributedText?.string ?? native.text ?? '';
    if (isAndroid && native instanceof android.widget.TextView)
        return native.getText()?.toString() ?? '';
    return view.text ?? '';
}
function springTrack(shift, { duration, bounce }) {
    return createTrack('y', [shift, 0], resolveTransition({ type: 'spring', duration, bounce }, 'y', 2), 0);
}
function fadeTrack({ duration }) {
    return createTrack('opacity', [0, 1], resolveTransition({ type: 'tween', duration: duration / 2, ease: 'easeOut' }, 'opacity', 2), 0);
}
function pieceAt(pieces, grapheme) {
    const index = pieces.findIndex(({ location, length }) => grapheme.start >= location && grapheme.start < location + length);
    return index === -1 ? undefined : index;
}
function layersOf(layer) {
    const sublayers = layer?.sublayers;
    if (!sublayers)
        return [];
    const layers = [];
    for (let i = 0; i < sublayers.count; i++)
        layers.push(sublayers.objectAtIndex(i));
    return layers;
}
function isClear(text) {
    if (!text.length)
        return true;
    const color = text.attributeAtIndexEffectiveRange(NSForegroundColorAttributeName, 0, null);
    return !color || color.isEqual(UIColor.clearColor);
}
function tabularFont(font) {
    const feature = NSDictionary.dictionaryWithObjectsForKeys([NUMBER_SPACING, MONOSPACED_NUMBERS], [UIFontFeatureTypeIdentifierKey, UIFontFeatureSelectorIdentifierKey]);
    const descriptor = font.fontDescriptor.fontDescriptorByAddingAttributes(NSDictionary.dictionaryWithObjectForKey([feature], UIFontDescriptorFeatureSettingsAttribute));
    return UIFont.fontWithDescriptorSize(descriptor, font.pointSize);
}
class RollAnimation {
    view;
    previous;
    next;
    options;
    finished;
    resolve;
    settled = false;
    held = false;
    queued = false;
    started = false;
    unwatch;
    native;
    container;
    pieces = [];
    attributed = null;
    hidden = null;
    color;
    shadow = null;
    delegate;
    observer;
    roll;
    constructor(view, previous, next, options) {
        this.view = view;
        this.previous = previous;
        this.next = next;
        this.options = options;
        this.finished = new Promise((resolve) => {
            this.resolve = resolve;
        });
        running.set(view, this);
        const { changes, removed } = diffFromEnd(previous, next);
        if (!changes.length && !removed.length) {
            this.end(true);
            return;
        }
        if (!isIOS && !isAndroid) {
            this.end(false);
            return;
        }
        if (reducedMotion()) {
            this.end(true);
            return;
        }
        view.on('loaded', this.schedule);
        view.on('unloaded', this.stop);
        if (isIOS)
            view.on('layoutChanged', this.layoutChanged);
        this.unwatch = watchLabel(view, this.changed);
        this.schedule();
    }
    then(onfulfilled, onrejected) {
        return this.finished.then(onfulfilled, onrejected);
    }
    /** Cancels the roll. The label keeps its final text. */
    stop = () => this.end(false);
    get paused() {
        return this.held;
    }
    pause() {
        if (this.settled || this.held)
            return;
        this.held = true;
        this.roll?.pause();
        if (this.container)
            holdLayer(this.container);
    }
    play() {
        if (this.settled || !this.held)
            return;
        this.held = false;
        this.roll?.resume();
        if (this.container)
            releaseLayer(this.container);
    }
    changed = () => this.end(false);
    motionChanged = () => {
        if (reducedMotion())
            this.end(true);
    };
    layoutChanged = () => {
        if (!this.container)
            return this.schedule();
        const native = this.view.nativeViewProtected;
        if (native !== this.native || !this.native?.window)
            return this.stop();
        this.container.frame = this.native.bounds;
    };
    schedule = () => {
        if (this.settled || this.queued)
            return;
        this.queued = true;
        void Promise.resolve().then(() => {
            this.queued = false;
            if (this.settled || this.started || !this.view.isLoaded)
                return;
            try {
                this.start();
            }
            catch {
                this.end(false);
            }
        });
    };
    start() {
        if (reducedMotion())
            return this.end(true);
        if (this.view.visibility !== 'visible')
            return this.end(false);
        if (isIOS)
            this.startIOS();
        else
            this.startAndroid();
    }
    startIOS() {
        const native = this.view.nativeViewProtected;
        if (!(native instanceof UILabel) || !native.window)
            return;
        if (native.bounds.size.width <= 0 || native.bounds.size.height <= 0)
            return;
        if (this.options.tabular)
            native.font = tabularFont(native.font);
        const attributed = native.attributedText;
        let before;
        try {
            if (attributed) {
                const copy = NSMutableAttributedString.alloc().initWithAttributedString(attributed);
                copy.replaceCharactersInRangeWithString({ location: 0, length: copy.length }, this.previous);
                native.attributedText = copy;
            }
            else
                native.text = this.previous;
            before = textLayer(native, 'letter');
        }
        finally {
            if (attributed)
                native.attributedText = attributed;
            else
                native.text = this.next;
        }
        const after = textLayer(native, 'letter');
        if (!before || !after)
            return this.end(false);
        this.started = true;
        const { changes, removed } = diffFromEnd(this.previous, this.next);
        const entering = new Map();
        const exiting = new Map();
        const assign = (map, pieces, grapheme, step) => {
            const index = pieceAt(pieces, grapheme);
            if (index !== undefined && !map.has(index))
                map.set(index, step);
        };
        changes.forEach(({ next, previous }, step) => {
            assign(entering, after.pieces, next, step);
            if (previous)
                assign(exiting, before.pieces, previous, step);
        });
        removed.forEach((grapheme, index) => assign(exiting, before.pieces, grapheme, changes.length + index));
        if (!entering.size && !exiting.size)
            return this.end(true);
        if (entering.size + exiting.size > MAX_POSITIONS)
            return this.end(false);
        const last = Math.max(...entering.values(), ...exiting.values());
        const { delay, stagger, direction } = this.options;
        const shift = native.font.lineHeight;
        const spring = springTrack(shift, this.options);
        const fade = fadeTrack(this.options);
        const container = CALayer.new();
        container.name = 'jolt:roll';
        container.frame = native.bounds;
        container.masksToBounds = true;
        const oldPieces = layersOf(before.layer);
        const newPieces = layersOf(after.layer);
        const start = CACurrentMediaTime();
        this.native = native;
        this.container = container;
        CATransaction.begin();
        CATransaction.setDisableActions(true);
        try {
            this.hide(native);
            oldPieces.forEach((piece, index) => {
                if (!exiting.has(index))
                    piece.removeFromSuperlayer();
            });
            if (before.layer)
                container.addSublayer(before.layer);
            if (after.layer)
                container.addSublayer(after.layer);
            native.layer.addSublayer(container);
            const roll = (piece, step, incoming) => {
                if (!incoming) {
                    piece.opacity = 0;
                    piece.transform = CATransform3DMakeTranslation(0, -direction * shift, 0);
                }
                const move = CAKeyframeAnimation.animationWithKeyPath('transform.translation.y');
                move.values = NSArray.arrayWithArray(spring.values.map((value) => direction * (incoming ? value : value - shift)));
                move.keyTimes = NSArray.arrayWithArray(spring.times);
                move.duration = spring.duration / 1000;
                const opacity = CAKeyframeAnimation.animationWithKeyPath('opacity');
                opacity.values = NSArray.arrayWithArray(fade.values.map((value) => (incoming ? value : 1 - value)));
                opacity.keyTimes = NSArray.arrayWithArray(fade.times);
                opacity.duration = fade.duration / 1000;
                const group = CAAnimationGroup.new();
                group.animations = NSArray.arrayWithArray([opacity, move]);
                group.duration = Math.max(spring.duration, fade.duration) / 1000;
                group.beginTime = start + (delay + step * stagger) / 1000;
                group.fillMode = kCAFillModeBackwards;
                if (step === last && !this.delegate)
                    this.delegate = group.delegate = completion((finished) => this.end(finished));
                piece.addAnimationForKey(group, 'jolt:roll');
                this.pieces.push(piece);
            };
            for (const [index, step] of exiting)
                roll(oldPieces[index], step, false);
            for (const [index, step] of entering)
                roll(newPieces[index], step, true);
            if (this.held)
                holdLayer(container);
            this.observer = Application.ios.addNotificationObserver(UIAccessibilityReduceMotionStatusDidChangeNotification, this.motionChanged);
        }
        finally {
            CATransaction.commit();
        }
    }
    hide(native) {
        this.color = native.textColor;
        // UILabel synthesizes an attributed string for plain text, so this is the usual path.
        const attributed = native.attributedText;
        if (attributed) {
            const hidden = NSMutableAttributedString.alloc().initWithAttributedString(attributed);
            const full = { location: 0, length: hidden.length };
            const shadow = NSShadow.new();
            shadow.shadowColor = UIColor.clearColor;
            for (const key of paintKeys())
                hidden.addAttributeValueRange(key, key === NSShadowAttributeName ? shadow : UIColor.clearColor, full);
            this.attributed = attributed;
            this.hidden = hidden;
            native.attributedText = hidden;
        }
        else
            native.textColor = UIColor.clearColor;
        this.shadow = native.shadowColor;
        native.shadowColor = null;
    }
    show(native) {
        // UIKit hands back a normalized copy of the attributed text and keeps the
        // clear color for text the app sets later, so "still ours" means the text
        // is still clear. A color the app painted meanwhile wins.
        const current = native.attributedText;
        if (!current || isClear(current)) {
            if (current && this.attributed && current.string === this.hidden?.string) {
                const restored = NSMutableAttributedString.alloc().initWithAttributedString(current);
                const full = { location: 0, length: restored.length };
                for (const key of paintKeys()) {
                    restored.removeAttributeRange(key, full);
                    this.attributed.enumerateAttributeInRangeOptionsUsingBlock(key, full, 0, (value, range) => {
                        if (value != null)
                            restored.addAttributeValueRange(key, value, range);
                    });
                }
                native.attributedText = restored;
            }
            if (this.color && native.textColor?.isEqual(UIColor.clearColor))
                native.textColor = this.color;
        }
        if (!native.shadowColor)
            native.shadowColor = this.shadow;
    }
    startAndroid() {
        const native = this.view.nativeViewProtected;
        if (!(native instanceof android.widget.TextView))
            return this.end(false);
        const { changes } = diffFromEnd(this.previous, this.next);
        if (!changes.length)
            return this.end(true);
        if (changes.length > MAX_POSITIONS)
            return this.end(false);
        this.started = true;
        const density = layout.getDisplayDensity();
        const shift = native.getLineHeight();
        const spring = springTrack(shift / density, this.options);
        const fade = fadeTrack(this.options);
        const starts = Array.create('int', changes.length);
        const ends = Array.create('int', changes.length);
        const previous = Array.create(java.lang.String, changes.length);
        changes.forEach(({ next, previous: old }, index) => {
            starts[index] = next.start;
            ends[index] = next.end;
            previous[index] = old?.text ?? '';
        });
        const times = Array.create('float', spring.times.length);
        const values = Array.create('float', spring.values.length);
        spring.times.forEach((time, index) => (times[index] = time));
        spring.values.forEach((value, index) => (values[index] = value * density));
        const { delay, stagger, direction, tabular } = this.options;
        let roll;
        try {
            roll = new org.rafaelaugusto.jolt.NumberRoll(native, starts, ends, previous, direction, times, values, spring.duration, Math.round(delay), Math.round(stagger), shift, fade.duration, tabular, new org.rafaelaugusto.jolt.NumberRoll.Callback({
                onEnd: (finished) => this.end(finished),
            }));
        }
        catch {
            // A JS-only update cannot install the native plugin. The label shows the final text.
            return this.end(false);
        }
        if (!roll.isSupported())
            return this.end(false);
        this.roll = roll;
        roll.start();
        if (this.held)
            this.roll?.pause();
    }
    end(finished) {
        if (this.settled)
            return;
        this.settled = true;
        const { view, native, container } = this;
        view.off('loaded', this.schedule);
        view.off('unloaded', this.stop);
        view.off('layoutChanged', this.layoutChanged);
        this.unwatch?.();
        if (running.get(view) === this)
            running.delete(view);
        if (this.observer)
            Application.ios.removeNotificationObserver(this.observer, UIAccessibilityReduceMotionStatusDidChangeNotification);
        if (this.delegate)
            forgetCompletion(this.delegate);
        if (native && container) {
            CATransaction.begin();
            CATransaction.setDisableActions(true);
            try {
                this.show(native);
                container.removeFromSuperlayer();
                for (const piece of this.pieces)
                    piece.removeAnimationForKey('jolt:roll');
            }
            finally {
                CATransaction.commit();
            }
        }
        this.roll?.cancel();
        this.pieces = [];
        this.native = this.container = this.delegate = this.observer = this.roll = undefined;
        this.attributed = this.hidden = null;
        this.resolve(finished);
    }
}
import { errorCode as joltErrorCode } from './core/error-code.js'
//# sourceMappingURL=roll.js.map