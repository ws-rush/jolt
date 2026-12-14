import { Application, GridLayout, Observable, Trace, isAndroid } from '@nativescript/core';
import { handoffSource } from '../scroll-handoff.js';
export { scrollHandoff } from '../scroll-handoff.js';
import { registerGestureEndpoints } from '../core/gesture-relations.js';
import { getDriver } from '../driver/index.js';
export { gestureRelations } from '../core/gesture-relations.js';
import { createGestureDriver, } from '../gesture-native.js';
import { motionValue, springValue, } from '../motion-value.js';
/** A GridLayout that provides native gesture dispatch and nested-scroll consumption. */
export class GestureSurface extends GridLayout {
    createNativeView() {
        if (isAndroid) {
            if (typeof org.rafaelaugusto.jolt.GestureSurface !== 'function')
                throw new Error(process.env.NODE_ENV !== 'production' ? 'Rebuild the native app to use GestureSurface.' : joltErrorCode("JQ7RPQ9"));
            return new org.rafaelaugusto.jolt.GestureSurface(this._context);
        }
        return super.createNativeView();
    }
}
const owners = new WeakMap();
const LIMIT = 1e9;
function bounds(input = {}) {
    if (!input || typeof input !== 'object')
        throw new TypeError(process.env.NODE_ENV !== 'production' ? 'Gesture bounds must be an object.' : joltErrorCode("JD97NTP"));
    const result = {
        minX: input.left ?? -LIMIT,
        maxX: input.right ?? LIMIT,
        minY: input.top ?? -LIMIT,
        maxY: input.bottom ?? LIMIT,
    };
    if (Object.values(result).some((value) => !Number.isFinite(value)) ||
        result.minX > result.maxX ||
        result.minY > result.maxY)
        throw new RangeError(process.env.NODE_ENV !== 'production' ? 'Gesture bounds must be finite and ordered.' : joltErrorCode("JIA34MC"));
    return result;
}
function settings(options) {
    for (const key of ['pan', 'pinch'])
        if (options[key] !== undefined &&
            typeof options[key] !== 'boolean' &&
            (!options[key] || typeof options[key] !== 'object'))
            throw new TypeError(process.env.NODE_ENV !== 'production' ? `Gesture ${key} must be boolean or an options object.` : joltErrorCode("JSZWHQL"));
    if (options.rotate !== undefined && typeof options.rotate !== 'boolean')
        throw new TypeError(process.env.NODE_ENV !== 'production' ? 'Gesture rotate must be boolean.' : joltErrorCode("J9692O9"));
    for (const key of [
        'onStart',
        'onMove',
        'onSettled',
        'onEnd',
        'onCancel',
        'onTap',
        'onDoubleTap',
        'onContactStart',
        'onContactEnd',
    ])
        if (options[key] !== undefined && typeof options[key] !== 'function')
            throw new TypeError(process.env.NODE_ENV !== 'production' ? `Gesture ${key} must be a function.` : joltErrorCode("J9L4JK9"));
    const pan = typeof options.pan === 'object' ? options.pan : {};
    const pinch = typeof options.pinch === 'object' ? options.pinch : {};
    const axis = pan.axis ?? 'both';
    if (!['x', 'y', 'both'].includes(axis))
        throw new TypeError(process.env.NODE_ENV !== 'production' ? 'Gesture pan axis must be x, y or both.' : joltErrorCode("JGLBL1H"));
    const result = {
        ...bounds(pan.bounds),
        axis: options.pan ? (axis === 'x' ? 1 : axis === 'y' ? 2 : 3) : 0,
        threshold: pan.threshold ?? 8,
        failOffset: pan.failOffset ?? 12,
        pinch: !!options.pinch,
        rotate: !!options.rotate,
        tap: !!options.onTap,
        doubleTap: !!options.onDoubleTap,
        contactEvents: !!(options.onContactStart || options.onContactEnd),
        minScale: pinch.min ?? 0.25,
        maxScale: pinch.max ?? 4,
    };
    if (![result.threshold, result.failOffset, result.minScale, result.maxScale].every((value) => Number.isFinite(value) && value > 0) ||
        result.minScale > result.maxScale)
        throw new RangeError(process.env.NODE_ENV !== 'production' ? 'Gesture thresholds and scale limits must be positive and ordered.' : joltErrorCode("JRRZL7C"));
    const scroll = handoffSource(options.scrollView);
    if (scroll && result.axis !== (scroll.axis === 'x' ? 1 : 2))
        throw new TypeError(process.env.NODE_ENV !== 'production' ? `Scroll handoff needs a ${scroll.axis}-axis pan.` : joltErrorCode("JLJLFAJ"));
    if (scroll &&
        (scroll.axis === 'x'
            ? pan.bounds?.left === undefined || pan.bounds?.right === undefined
            : pan.bounds?.top === undefined || pan.bounds?.bottom === undefined))
        throw new TypeError(process.env.NODE_ENV !== 'production' ? 'Scroll handoff needs explicit bounds on its pan axis.' : joltErrorCode("JBANVF7"));
    return result;
}
/** Compose native pan/pinch/rotation and exclusive single/double taps on one surface. */
export function gestures(surface, options = {}) {
    if (!(surface instanceof GestureSurface))
        throw new TypeError(process.env.NODE_ENV !== 'production' ? 'gestures() requires a GestureSurface.' : joltErrorCode("J4ONHGD"));
    if (!options || typeof options !== 'object')
        throw new TypeError(process.env.NODE_ENV !== 'production' ? 'Gesture options must be an object.' : joltErrorCode("JX71BKW"));
    let config = settings(options);
    const scroll = handoffSource(options.scrollView)?.view;
    if (scroll) {
        let ancestor = scroll.parent;
        while (ancestor && ancestor !== surface)
            ancestor = ancestor.parent;
        if (ancestor !== surface)
            throw new TypeError(process.env.NODE_ENV !== 'production' ? 'The scroller must be inside the GestureSurface.' : joltErrorCode("JK982VF"));
    }
    const initial = { x: 0, y: 0, scale: 1, rotate: 0, ...options.initial };
    if (Object.values(initial).some((value) => !Number.isFinite(value)))
        throw new RangeError(process.env.NODE_ENV !== 'production' ? 'Initial gesture values must be finite.' : joltErrorCode("JXFPUNF"));
    if (initial.x < config.minX ||
        initial.x > config.maxX ||
        initial.y < config.minY ||
        initial.y > config.maxY ||
        initial.scale < config.minScale ||
        initial.scale > config.maxScale)
        throw new RangeError(process.env.NODE_ENV !== 'production' ? 'Initial gesture values must be within their bounds.' : joltErrorCode("J28K98I"));
    const keys = ['x', 'y', 'scale', 'rotate'];
    const values = keys.map((key) => springValue(motionValue(initial[key]), options.spring));
    let driver, ended = false, held = false, suspended = false, disposing = false;
    const position = () => ({
        x: values[0].get(),
        y: values[1].get(),
        scale: values[2].get(),
        rotate: values[3].get(),
    });
    const emit = (handler, event) => {
        try {
            handler?.(event);
        }
        catch (error) {
            Trace.write(`Jolt gesture callback failed: ${String(error)}`, Trace.categories.Error, Trace.messageType.error);
        }
    };
    const sample = () => ({
        ...position(),
        velocityX: values[0].getVelocity(),
        velocityY: values[1].getVelocity(),
    });
    let cancelWatch, settling = false, reported;
    const watch = () => {
        if (ended || cancelWatch)
            return;
        cancelWatch = getDriver().frame(() => {
            cancelWatch = undefined;
            if (ended)
                return;
            if (options.onMove && driver?.active) {
                const event = sample();
                if (reported && keys.some((key) => event[key] !== reported[key]))
                    emit(options.onMove, event);
                reported = event;
                return watch();
            }
            reported = undefined;
            if (!settling)
                return;
            if (driver?.active || values.some((value) => value.moving))
                return watch();
            settling = false;
            emit(options.onSettled, sample());
        });
    };
    const callback = (state, velocityX, velocityY) => {
        if (ended)
            return;
        const event = { ...position(), velocityX, velocityY };
        if (state === 1) {
            settling = false;
            if (options.onMove) {
                reported = event;
                watch();
            }
        }
        else if ((state === 2 || state === 3) && options.onSettled) {
            settling = true;
            watch();
        }
        emit([
            undefined,
            options.onStart,
            options.onEnd,
            options.onCancel,
            options.onTap,
            options.onDoubleTap,
            options.onContactStart,
            options.onContactEnd,
        ][state], event);
    };
    const detach = () => {
        const previous = driver;
        driver = undefined;
        previous?.dispose();
    };
    let observedItems;
    const cancelInput = () => driver?.cancel();
    const watchItems = () => {
        cancelInput();
        observedItems?.off('change', cancelInput);
        const items = scroll?.items;
        observedItems = items instanceof Observable ? items : undefined;
        observedItems?.on('change', cancelInput);
    };
    // A new layout contract requires explicit reattachment. Never keep consuming
    // a contact with stale axis/limits while a plugin rebuilds its native layout.
    const layoutContractChanged = () => control.dispose();
    const refreshEnabled = () => driver?.enabled(!held &&
        !suspended &&
        surface.isEnabled !== false &&
        surface.isUserInteractionEnabled !== false);
    const attach = () => {
        if (ended ||
            driver ||
            !surface.isLoaded ||
            !surface.nativeViewProtected ||
            (scroll && !scroll.nativeViewProtected))
            return;
        try {
            driver = createGestureDriver(surface, scroll, values, config, callback);
            refreshEnabled();
        }
        catch (error) {
            control.dispose();
            throw error;
        }
    };
    const suspend = () => {
        suspended = true;
        driver?.enabled(false);
    };
    const resume = () => {
        suspended = false;
        refreshEnabled();
    };
    const move = (next, animated) => {
        if (ended)
            return;
        if (!next ||
            typeof next !== 'object' ||
            Object.entries(next).some(([key, value]) => !keys.includes(key) || !Number.isFinite(value)))
            throw new TypeError(process.env.NODE_ENV !== 'production' ? 'Gesture positions must contain finite x, y, scale or rotate values.' : joltErrorCode("JJI7GLF"));
        if (!driver)
            throw new Error(process.env.NODE_ENV !== 'production' ? 'Load the GestureSurface before moving its gesture values.' : joltErrorCode("JUIJHTQ"));
        const target = { ...position(), ...next };
        driver.settle(keys.map((key) => target[key]), animated);
        if (animated && options.onSettled) {
            settling = true;
            watch();
        }
    };
    const control = {
        x: values[0],
        y: values[1],
        scale: values[2],
        rotate: values[3],
        get position() {
            return position();
        },
        get active() {
            return driver?.active ?? false;
        },
        get paused() {
            return held;
        },
        get disposed() {
            return ended;
        },
        settleTo: (next) => move(next, true),
        jumpTo: (next) => move(next, false),
        updateBounds(next) {
            config = {
                ...config,
                ...bounds({
                    left: config.minX,
                    right: config.maxX,
                    top: config.minY,
                    bottom: config.maxY,
                    ...next,
                }),
            };
            driver?.bounds(config);
        },
        cancel() {
            driver?.cancel();
        },
        pause() {
            held = true;
            driver?.enabled(false);
        },
        play() {
            held = false;
            refreshEnabled();
        },
        dispose() {
            if (ended || disposing)
                return;
            disposing = true;
            detach();
            ended = true;
            cancelWatch?.();
            cancelWatch = undefined;
            surface.off('loaded', attach);
            surface.off('unloaded', detach);
            surface.off('isEnabledChange', refreshEnabled);
            surface.off('isUserInteractionEnabledChange', refreshEnabled);
            scroll?.off('loaded', attach);
            scroll?.off('unloaded', detach);
            scroll?.off('itemsChange', watchItems);
            for (const name of [
                'orientationChange',
                'spanCountChange',
                'reverseLayoutChange',
                'layoutStyleChange',
                'colWidthChange',
                'rowHeightChange',
            ])
                scroll?.off(name, layoutContractChanged);
            observedItems?.off('change', cancelInput);
            observedItems = undefined;
            Application.off(Application.suspendEvent, suspend);
            Application.off(Application.resumeEvent, resume);
            values.forEach((value) => value.dispose());
            if (owners.get(surface) === control)
                owners.delete(surface);
        },
    };
    owners.get(surface)?.dispose();
    owners.set(surface, control);
    registerGestureEndpoints(control, (kind = 'pan') => {
        if (!driver?.endpoint || ended)
            throw new Error(process.env.NODE_ENV !== 'production' ? 'Load the gesture surface before declaring relationships.' : joltErrorCode("J58YEUJ"));
        if ((kind === 'pan' && !options.pan) ||
            (kind === 'pinch' && !options.pinch) ||
            (kind === 'rotate' && !options.rotate) ||
            (kind === 'tap' && !options.onTap && !options.onDoubleTap) ||
            kind === 'longPress')
            throw new TypeError(process.env.NODE_ENV !== 'production' ? `This controller does not enable ${kind}.` : joltErrorCode("JJZELE8"));
        return driver.endpoint(kind);
    });
    surface.on('loaded', attach);
    surface.on('unloaded', detach);
    surface.on('isEnabledChange', refreshEnabled);
    surface.on('isUserInteractionEnabledChange', refreshEnabled);
    scroll?.on('loaded', attach);
    scroll?.on('unloaded', detach);
    scroll?.on('itemsChange', watchItems);
    for (const name of [
        'orientationChange',
        'spanCountChange',
        'reverseLayoutChange',
        'layoutStyleChange',
        'colWidthChange',
        'rowHeightChange',
    ])
        scroll?.on(name, layoutContractChanged);
    watchItems();
    Application.on(Application.suspendEvent, suspend);
    Application.on(Application.resumeEvent, resume);
    try {
        attach();
    }
    catch (error) {
        control.dispose();
        throw error;
    }
    return control;
}
import { errorCode as joltErrorCode } from '../core/error-code.js'
//# sourceMappingURL=index.js.map