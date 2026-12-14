import { Application } from '@nativescript/core';
import { toViews } from './animate.js';
import { onReducedMotion, reducedMotion } from './config.js';
import { pointerPoint, resolvePointerOptions, } from './core/pointer.js';
import { asRoot, motionValue, springValue, liveValueInput, } from './motion-value.js';
import { pointerInput } from './pointer-input.js';
/** Hover from mice and supported hovering pens. Ordinary touch is not hover. */
export function pointerFollow(target, input = {}) {
    const options = resolvePointerOptions(input);
    const views = toViews(target);
    if (views.length !== 1)
        throw new TypeError(process.env.NODE_ENV !== 'production' ? 'pointerFollow requires one input region.' : joltErrorCode("JGY5MA3"));
    let view = views[0];
    const raw = {
        x: motionValue(options.rest.x),
        y: motionValue(options.rest.y),
        presence: motionValue(0),
    };
    const nodes = [];
    try {
        if (input.spring !== false) {
            nodes.push(springValue(raw.x, { ...input.spring, initial: options.rest.x }));
            nodes.push(springValue(raw.y, { ...input.spring, initial: options.rest.y }));
        }
    }
    catch (error) {
        nodes.forEach((node) => node.dispose());
        throw error;
    }
    let native;
    let nativeTarget;
    let disposed = false, suspended = false, active = false, disabled = options.disabled, available = false, generation = 0;
    const blocked = () => disabled ||
        suspended ||
        Application.suspended ||
        reducedMotion() ||
        !view?.isEnabled ||
        view.visibility !== 'visible';
    const reset = (immediate = false) => {
        active = false;
        asRoot(raw.presence).set(0);
        for (const [index, channel] of ['x', 'y'].entries()) {
            const follower = nodes[index] && liveValueInput(nodes[index]);
            if (immediate)
                follower?.node.reduced(true);
            asRoot(raw[channel]).set(options.rest[channel]);
            if (immediate) {
                follower?.node.reduced(input.spring === false || input.spring?.duration === 0 || reducedMotion());
                follower?.changed();
            }
        }
    };
    const detach = () => {
        generation++;
        native?.dispose();
        native = undefined;
        nativeTarget = undefined;
        available = false;
        reset(true);
    };
    const attach = () => {
        if (native && nativeTarget !== view?.nativeViewProtected)
            detach();
        if (disposed || native || !view?.isLoaded || blocked())
            return;
        const current = ++generation;
        native = pointerInput(view, (x, y, width, height, inside) => {
            if (disposed || current !== generation)
                return;
            if (blocked()) {
                reset(true);
                return;
            }
            const point = inside ? pointerPoint(x, y, width, height, options) : undefined;
            if (!point) {
                reset();
                return;
            }
            active = true;
            asRoot(raw.x).set(point.x);
            asRoot(raw.y).set(point.y);
            asRoot(raw.presence).set(1);
        });
        available = !!native;
        nativeTarget = view.nativeViewProtected;
    };
    const refresh = () => {
        if (disposed)
            return;
        if (blocked())
            detach();
        else {
            attach();
            native?.refresh();
        }
    };
    const offReduced = onReducedMotion(refresh);
    const events = ['layoutChanged', 'isEnabledChange', 'visibilityChange'];
    const controller = {
        x: nodes[0] ?? raw.x,
        y: nodes[1] ?? raw.y,
        presence: raw.presence,
        get active() {
            return active;
        },
        get available() {
            return available;
        },
        get disposed() {
            return disposed;
        },
        get suspended() {
            return suspended || Application.suspended;
        },
        update(state) {
            if (disposed)
                throw new Error(process.env.NODE_ENV !== 'production' ? 'Pointer controller is disposed.' : joltErrorCode("J9LDYW1"));
            if (!state || typeof state.disabled !== 'boolean')
                throw new TypeError(process.env.NODE_ENV !== 'production' ? 'disabled must be boolean.' : joltErrorCode("J8O7X4J"));
            disabled = state.disabled;
            refresh();
        },
        refresh,
        suspend() {
            if (!disposed && !suspended) {
                suspended = true;
                detach();
            }
        },
        resume() {
            if (!disposed && suspended) {
                suspended = false;
                refresh();
            }
        },
        dispose() {
            if (disposed)
                return;
            disposed = true;
            detach();
            offReduced();
            Application.off(Application.suspendEvent, detach);
            Application.off(Application.resumeEvent, refresh);
            view?.off('loaded', attach);
            view?.off('unloaded', detach);
            view?.style.off('visibilityChange', refresh);
            for (const event of events)
                view?.off(event, refresh);
            view = undefined;
            nodes.forEach((node) => node.dispose());
        },
    };
    try {
        view.on('loaded', attach);
        view.on('unloaded', detach);
        view.style.on('visibilityChange', refresh);
        for (const event of events)
            view.on(event, refresh);
        Application.on(Application.suspendEvent, detach);
        Application.on(Application.resumeEvent, refresh);
        attach();
    }
    catch (error) {
        controller.dispose();
        throw error;
    }
    return controller;
}
import { errorCode as joltErrorCode } from './core/error-code.js'
//# sourceMappingURL=pointer.js.map