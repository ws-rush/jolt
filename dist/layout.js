import { layoutExit, exitBudget } from './core/layout-exit.js';
import { captureExit, watchRemovals, requireExitCapture, } from './layout-exit.js';
import { reducedMotion, onReducedMotion } from './config.js';
import { Application, isIOS } from '@nativescript/core';
import { prepareAnimation, toView } from './animate.js';
import { getDriver } from './driver/index.js';
import { captureValue, propertyRevision, arrivalOf, setArrival, } from './engine.js';
import { interactionSurface } from './interaction-surface.js';
import { readValue, writeValue } from './properties.js';
import { springs } from './transition.js';
const pending = new WeakMap();
const playing = new WeakMap();
const properties = ['x', 'y', 'scaleX', 'scaleY'];
export function animateLayout(container, changeOrOptions, options) {
    const host = toView(container);
    const change = typeof changeOrOptions === 'function' ? changeOrOptions : undefined;
    const input = change ? options : changeOrOptions;
    const { size = 'scale', enter = true, exit: exitInput, maxSnapshotPixels, ...transition } = normalize(input);
    // Validate the complete transition before changing children or cancelling an earlier request.
    prepareAnimation(host, { x: [0, 1], y: [0, 1], scaleX: [1, 2], scaleY: [1, 2], opacity: [0, 1] }, transition);
    const exit = layoutExit(exitInput), budget = exitBudget(maxSnapshotPixels);
    const driver = getDriver();
    const before = new Map();
    const ready = laidOut(host);
    if (ready && exit && !reducedMotion())
        requireExitCapture();
    if (ready)
        for (const child of childrenOf(host)) {
            const frame = frameOf(child);
            if (frame)
                before.set(child, {
                    frame,
                    originX: child.originX,
                    originY: child.originY,
                    rotate: child.rotate,
                    rotateX: child.rotateX,
                    rotateY: child.rotateY,
                    values: {
                        x: captureValue(child, 'x'),
                        y: captureValue(child, 'y'),
                        scaleX: captureValue(child, 'scaleX'),
                        scaleY: captureValue(child, 'scaleY'),
                    },
                });
        }
    let resolve;
    let reject;
    const finished = new Promise((done, fail) => {
        resolve = done;
        reject = fail;
    });
    let arrive;
    const arrival = new Promise((done) => (arrive = done));
    const owned = [];
    const exits = new Map(), exitAnimations = [];
    let detachRemovals, releaseReduced;
    let pixels = 0;
    let settled = false;
    let detach;
    const cleanup = () => {
        detachRemovals?.();
        detachRemovals = undefined;
        releaseReduced?.();
        releaseReduced = undefined;
        for (const exit of exits.values())
            exit.dispose();
        exits.clear();
        detach?.();
        detach = undefined;
        host.off('unloaded', stop);
        Application.off(Application.suspendEvent, stop);
        if (pending.get(host) === handle)
            pending.delete(host);
        const active = playing.get(host);
        active?.delete(handle);
        if (!active?.size)
            playing.delete(host);
        before.clear();
        owned.forEach((child) => child.detach());
        arrive();
    };
    const complete = (result, error) => {
        if (settled)
            return;
        settled = true;
        cleanup();
        if (error !== undefined)
            reject(error);
        else
            resolve(result);
    };
    // A cancelled FLIP settles into the real layout rather than leaving a temporary inverse offset.
    // The engine marker protects any animation that took ownership after this operation.
    const restoreOne = ({ view, handle: child, targets }) => {
        const current = targets.filter((target) => propertyRevision(view, target.property) === target.token);
        child.stop();
        for (const target of current)
            if (propertyRevision(view, target.property) === target.token)
                writeValue(view, target.property, target.value);
        if (current.length)
            driver.sync?.(view);
    };
    const restore = () => {
        owned.forEach(restoreOne);
    };
    function stop() {
        if (settled)
            return;
        restore();
        complete(false);
    }
    const handle = {
        finished,
        stop,
        then: (onfulfilled, onrejected) => finished.then(onfulfilled, onrejected),
    };
    setArrival(handle, arrival);
    const run = () => {
        if (settled)
            return;
        detachRemovals?.();
        detachRemovals = undefined;
        detach?.();
        detach = undefined;
        if (!laidOut(host)) {
            stop();
            return;
        }
        if (pending.get(host) === handle)
            pending.delete(host);
        const previous = [...(playing.get(host) ?? [])];
        try {
            const prepared = [];
            for (const child of childrenOf(host)) {
                const now = frameOf(child);
                if (!now)
                    continue;
                const was = before.get(child);
                const frames = was
                    ? inverse(child, was, now, size)
                    : enter
                        ? { opacity: [0, child.opacity] }
                        : undefined;
                if (frames && Object.keys(frames).length)
                    prepared.push({
                        view: child,
                        frames,
                        start: prepareAnimation(child, frames, transition),
                    });
            }
            for (const [view, capture] of exits) {
                if (view.parent || !exit || reducedMotion()) {
                    capture.dispose();
                    exits.delete(view);
                }
                else
                    exitAnimations.push(capture.play(exit, transition));
            }
            before.clear();
            // Selection lasts only for starting these tracks; their native geometry driver stays until completion.
            for (const { view, frames, start } of prepared) {
                const surface = interactionSurface(view);
                try {
                    const child = start();
                    const targets = Object.entries(frames).map(([property, frames]) => ({
                        property: property,
                        value: frames.at(-1),
                        token: propertyRevision(view, property),
                    }));
                    const item = {
                        view,
                        handle: child,
                        targets,
                        detach: () => view.off('unloaded', unloaded),
                    };
                    const unloaded = () => {
                        item.detach();
                        if (!settled)
                            restoreOne(item);
                    };
                    // Keyed reorder may unload/reinsert the same native view. Do not persist its FLIP offset.
                    view.on('unloaded', unloaded);
                    owned.push(item);
                }
                finally {
                    surface.dispose();
                }
            }
            const active = playing.get(host) ?? new Set();
            active.add(handle);
            playing.set(host, active);
            // Replacements start before old handles stop so the engine can transfer velocity.
            for (const old of previous)
                old.stop();
            void Promise.all(owned.map(({ handle }) => arrivalOf(handle))).then(arrive);
            const finished = owned.map(({ handle }) => handle.finished);
            for (const handle of exitAnimations)
                finished.push(handle.finished);
            void Promise.all(finished).then((results) => complete(results.every(Boolean)), (error) => {
                restore();
                complete(false, error);
            });
        }
        catch (error) {
            restore();
            complete(false, error);
        }
    };
    pending.get(host)?.stop();
    pending.set(host, handle);
    host.on('unloaded', stop);
    Application.on(Application.suspendEvent, stop);
    try {
        if (ready && exit && !reducedMotion()) {
            detachRemovals = watchRemovals(host, (view) => {
                if (!before.has(view) || exits.has(view) || pixels >= budget || !host.isLoaded)
                    return;
                const captured = captureExit(view, budget - pixels);
                if (captured) {
                    pixels += captured.pixels();
                    exits.set(view, captured);
                }
            });
            releaseReduced = onReducedMotion((value) => {
                if (value)
                    stop();
            });
        }
        const result = change?.();
        if (result && typeof result.then === 'function') {
            void Promise.resolve(result).catch(() => { });
            throw new TypeError(process.env.NODE_ENV !== 'production' ? 'Layout mutations must be synchronous. Call animateLayout after awaited work.' : joltErrorCode("JOM28SR"));
        }
        if (!settled) {
            if (!ready || !laidOut(host))
                complete(true);
            else {
                if (!driver.afterLayout || !driver.layoutFrame)
                    throw new Error(process.env.NODE_ENV !== 'production' ? 'The animation driver does not support layout changes.' : joltErrorCode("J2ZUQWS"));
                detach = driver.afterLayout(host, run);
                // Always request a pass, including a no-op mutation: no arbitrary timer or hanging wait.
                host.requestLayout();
            }
        }
    }
    catch (error) {
        stop();
        throw error;
    }
    return handle;
}
function normalize(input) {
    if (typeof input === 'string') {
        if (!Object.hasOwn(springs, input))
            throw new TypeError(process.env.NODE_ENV !== 'production' ? `Unknown layout spring "${input}".` : joltErrorCode("JZD7D5Y"));
        return normalize({ ...springs[input] });
    }
    if (input === undefined)
        return {};
    if (!input || typeof input !== 'object' || Array.isArray(input))
        throw new TypeError(process.env.NODE_ENV !== 'production' ? 'Invalid layout options.' : joltErrorCode("JVDUK86"));
    const allowed = new Set([
        'type',
        'duration',
        'ease',
        'times',
        'stiffness',
        'damping',
        'mass',
        'bounce',
        'velocity',
        'delay',
        'size',
        'enter',
        'exit',
        'maxSnapshotPixels',
    ]);
    for (const key of Object.keys(input))
        if (!allowed.has(key))
            throw new TypeError(process.env.NODE_ENV !== 'production' ? `Unsupported layout option "${key}".` : joltErrorCode("J4RYEML"));
    if (input.size !== undefined && input.size !== false && input.size !== 'scale')
        throw new TypeError(process.env.NODE_ENV !== 'production' ? 'Layout size must be "scale" or false.' : joltErrorCode("J4L4WKO"));
    if (input.enter !== undefined && typeof input.enter !== 'boolean')
        throw new TypeError(process.env.NODE_ENV !== 'production' ? 'Layout enter must be boolean.' : joltErrorCode("JLX3X7N"));
    if (input.type !== undefined && input.type !== 'spring' && input.type !== 'tween')
        throw new TypeError(process.env.NODE_ENV !== 'production' ? 'Layout type must be "spring" or "tween".' : joltErrorCode("J2LMLPC"));
    const numbers = input;
    for (const key of [
        'duration',
        'delay',
        'stiffness',
        'damping',
        'mass',
        'bounce',
        'velocity',
    ]) {
        const value = numbers[key];
        if (value !== undefined && (typeof value !== 'number' || !Number.isFinite(value)))
            throw new RangeError(process.env.NODE_ENV !== 'production' ? `Layout ${key} must be finite.` : joltErrorCode("J1Q4DBG"));
        if (typeof value === 'number') {
            if (['duration', 'delay', 'damping'].includes(key) && value < 0)
                throw new RangeError(process.env.NODE_ENV !== 'production' ? `Layout ${key} must be nonnegative.` : joltErrorCode("JR5N2OJ"));
            if (['stiffness', 'mass'].includes(key) && value <= 0)
                throw new RangeError(process.env.NODE_ENV !== 'production' ? `Layout ${key} must be positive.` : joltErrorCode("JHOA99C"));
            if (key === 'bounce' && (value < -1 || value > 1))
                throw new RangeError(process.env.NODE_ENV !== 'production' ? 'Layout bounce must be between -1 and 1.' : joltErrorCode("JAYSTHD"));
        }
    }
    const physical = ['stiffness', 'damping', 'mass'].some((key) => numbers[key] !== undefined);
    const spring = input.type === 'spring' ||
        (input.type !== 'tween' &&
            ['bounce', 'velocity', 'stiffness', 'damping', 'mass'].some((key) => numbers[key] !== undefined));
    if (spring && !physical && input.duration === 0)
        throw new RangeError(process.env.NODE_ENV !== 'production' ? 'A duration-based layout spring must have positive duration; use a zero-duration tween to settle immediately.' : joltErrorCode("J17GBL4"));
    layoutExit(input.exit);
    exitBudget(input.maxSnapshotPixels);
    const result = { ...input };
    if ('ease' in result && Array.isArray(result.ease))
        result.ease = [...result.ease];
    if ('times' in result && result.times)
        result.times = [...result.times];
    return result;
}
function inverse(view, was, now, size) {
    // Origin/rotation changes require a different affine transform, not a translation/scale FLIP.
    if (view.originX !== was.originX ||
        view.originY !== was.originY ||
        view.rotate !== was.rotate ||
        was.rotateX ||
        was.rotateY ||
        view.rotateX ||
        view.rotateY)
        return undefined;
    const frames = {};
    const width = was.frame.width - now.width, height = was.frame.height - now.height;
    const resized = Math.abs(width) > 0.25 || Math.abs(height) > 0.25;
    const native = view.nativeViewProtected;
    // UIKit and Android both use 1 for their resolved right-to-left direction.
    const rtl = !!native &&
        (isIOS
            ? native.effectiveUserInterfaceLayoutDirection
            : native.getLayoutDirection?.()) === 1;
    for (const property of properties) {
        const current = was.values[property]();
        if (current === undefined)
            continue; // A newer explicit animation owns this property.
        let start;
        if (property === 'x')
            start =
                was.frame.x -
                    now.x +
                    current +
                    (size === 'scale' && resized
                        ? width * was.originX
                        : size === false && rtl
                            ? width
                            : 0);
        else if (property === 'y')
            start =
                was.frame.y -
                    now.y +
                    current +
                    (size === 'scale' && resized ? height * was.originY : 0);
        else {
            if (size !== 'scale')
                continue;
            start =
                current *
                    (property === 'scaleX'
                        ? was.frame.width / now.width
                        : was.frame.height / now.height);
        }
        const end = readValue(view, property);
        if (Math.abs(start - end) > (property.startsWith('scale') ? 0.0001 : 0.25))
            frames[property] = [start, end];
    }
    return frames;
}
function laidOut(view) {
    if (!view.isLoaded || !view.nativeViewProtected)
        return false;
    for (let current = view; current; current = current.parent)
        if (current.isCollapsed)
            return false;
    return true;
}
function frameOf(view) {
    if (!laidOut(view))
        return undefined;
    const frame = getDriver().layoutFrame?.(view);
    return frame &&
        Object.values(frame).every(Number.isFinite) &&
        frame.width > 0 &&
        frame.height > 0
        ? frame
        : undefined;
}
function childrenOf(host) {
    const children = [];
    host.eachChildView((child) => {
        children.push(child);
        return true;
    });
    return children;
}
import { errorCode as joltErrorCode } from './core/error-code.js'
//# sourceMappingURL=layout.js.map