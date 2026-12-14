import { effectOptions, effectOwnership, effectTarget } from './effect.js';
import { bounded } from './surface-effect.js';
const sources = new WeakMap();
function source(host) {
    let entry = sources.get(host.identity);
    if (!entry) {
        entry = new KeyboardSource(host);
        sources.set(host.identity, entry);
    }
    return entry;
}
function editable(document) {
    let element = document.activeElement;
    while (element?.shadowRoot?.activeElement)
        element = element.shadowRoot.activeElement;
    return !!element?.matches('textarea:not([readonly]):not(:disabled),input:not([readonly]):not(:disabled):not([type=button]):not([type=checkbox]):not([type=radio]):not([type=range]):not([type=submit]):not([type=reset]):not([type=file]):not([type=color]),[contenteditable=""],[contenteditable="true"]');
}
class KeyboardSource {
    host;
    listeners = new Set();
    off = [];
    value;
    restingHeight = 0;
    restingWidth = 0;
    constructor(host) {
        this.host = host;
        this.value = this.measure();
    }
    measure() {
        const document = this.host.document, view = document.defaultView;
        const keyboard = view.navigator
            .virtualKeyboard;
        const viewport = view.visualViewport, height = view.innerHeight, focused = editable(document);
        // Some mobile browsers resize both viewports. Remember the unfocused
        // height so visibility can still be estimated without lifting content twice.
        // A width change invalidates the baseline (rotation / window resizing).
        if (Math.abs(view.innerWidth - this.restingWidth) > 1) {
            this.restingWidth = view.innerWidth;
            this.restingHeight = height;
        }
        else if (!focused)
            this.restingHeight = Math.max(this.restingHeight, height);
        let rect = { left: 0, top: height, right: view.innerWidth, bottom: height }, covered = 0, visible = false;
        let backend = 'none', accuracy = 'unavailable';
        if (keyboard &&
            typeof keyboard.addEventListener === 'function' &&
            keyboard.boundingRect &&
            (keyboard.overlaysContent === true || keyboard.boundingRect.height > 0)) {
            backend = 'virtual-keyboard';
            accuracy = 'exact';
            const box = keyboard.boundingRect;
            visible = box.height > 0 && box.width > 0;
            if (visible) {
                rect = { left: box.left, top: box.top, right: box.right, bottom: box.bottom };
                if (box.bottom >= height - 2)
                    covered = Math.max(0, Math.min(height, height - box.top));
            }
        }
        else if (viewport) {
            backend = 'visual-viewport';
            accuracy = 'estimated';
            // Focus plus a substantial unscaled viewport reduction is only an estimate.
            // Do not double-count browsers that already resized the layout viewport.
            const gap = height - viewport.height - viewport.offsetTop;
            if (focused && Math.abs(viewport.scale - 1) < 0.01) {
                // Browser panning moves the visual viewport without closing the keyboard.
                // Detect its reduction independently of the current viewport origin.
                visible = height - viewport.height > 80 || this.restingHeight - height > 80;
                if (visible && gap > 0) {
                    covered = Math.min(height, gap);
                    rect = {
                        left: 0,
                        top: height - covered,
                        right: view.innerWidth,
                        bottom: height,
                    };
                }
            }
        }
        return Object.freeze({
            visible,
            height: covered,
            duration: 0,
            transition: Object.freeze({ duration: 0 }),
            backend,
            accuracy,
            rect: Object.freeze(rect),
        });
    }
    refresh = () => {
        const next = this.measure();
        if (JSON.stringify(next) === JSON.stringify(this.value))
            return;
        this.value = next;
        for (const listener of [...this.listeners])
            this.deliver(listener);
    };
    deliver(listener) {
        try {
            listener(this.value);
        }
        catch (error) {
            this.host.error(error);
        }
    }
    subscribe(listener) {
        if (!this.listeners.size) {
            this.value = this.measure();
            const document = this.host.document, view = document.defaultView;
            const keyboard = view.navigator.virtualKeyboard;
            const on = (target, name) => {
                if (!target?.addEventListener)
                    return;
                target.addEventListener(name, this.refresh, { passive: true });
                this.off.push(() => target.removeEventListener(name, this.refresh));
            };
            on(keyboard, 'geometrychange');
            on(view.visualViewport, 'resize');
            on(view.visualViewport, 'scroll');
            on(view, 'resize');
            on(view, 'orientationchange');
            on(document, 'focusin');
            on(document, 'focusout');
        }
        this.listeners.add(listener);
        this.deliver(listener);
        return () => {
            this.listeners.delete(listener);
            if (!this.listeners.size)
                for (const off of this.off.splice(0))
                    off();
        };
    }
    snapshot() {
        return this.measure();
    }
}
export function createKeyboardSubscription(callback, host) {
    if (typeof callback !== 'function')
        throw new TypeError(process.env.NODE_ENV !== 'production' ? 'onKeyboard needs a callback.' : joltErrorCode("J1FGDL0"));
    const keyboard = source(host);
    let ended = false, held = false, unlisten, unregister;
    const stop = () => {
        if (ended)
            return;
        ended = true;
        unlisten?.();
        unregister?.();
    };
    const handle = Object.defineProperties(Object.assign(stop, {
        pause() {
            if (!ended && !held) {
                held = true;
                unlisten?.();
                unlisten = undefined;
            }
        },
        play() {
            if (!ended && held) {
                held = false;
                unlisten = keyboard.subscribe(callback);
                if (ended || held) {
                    unlisten();
                    unlisten = undefined;
                }
            }
        },
        dispose: stop,
        cancel: stop,
        snapshot: () => keyboard.snapshot(),
    }), { disposed: { get: () => ended }, paused: { get: () => held } });
    try {
        unregister = host.register(host.document.documentElement, handle, () => { });
        unlisten = keyboard.subscribe(callback);
        if (ended)
            unlisten();
        return handle;
    }
    catch (error) {
        stop();
        throw error;
    }
}
export function createKeyboardFollower(target, options, host) {
    const view = effectTarget(target, host);
    effectOptions(options, ['offset']);
    const offset = bounded(options.offset ?? 0, 'offset', 0, 10000);
    let ended = false, held = false, keyboard;
    const y = host.motionValue(0), off = [];
    let binding;
    const stop = () => {
        if (ended)
            return;
        ended = true;
        keyboard?.dispose();
        binding?.dispose();
        y.dispose();
        for (const release of off.splice(0).reverse())
            release();
    };
    const refresh = () => {
        if (ended)
            return;
        if (!target.isConnected ||
            target.ownerDocument !== host.document ||
            !binding?.owns()) {
            stop();
            return;
        }
        // A target in a hidden host, such as a closed dialog, keeps its offset until it has a box.
        if (held || !target.getClientRects().length)
            return;
        const state = source(host).snapshot(), rect = target.getBoundingClientRect();
        const scale = target.offsetHeight > 0 ? rect.height / target.offsetHeight : 1;
        const bottom = rect.bottom - y.get() * scale;
        const intersects = rect.right > state.rect.left && rect.left < state.rect.right;
        y.set(state.visible && intersects
            ? Math.min(0, (state.rect.top - bottom - offset) / (scale || 1))
            : 0);
    };
    const handle = Object.defineProperties(Object.assign(stop, {
        pause() {
            if (!ended && !held) {
                held = true;
                keyboard?.pause();
            }
        },
        play() {
            if (!ended && held) {
                held = false;
                keyboard?.play();
                refresh();
            }
        },
        dispose: stop,
        cancel: stop,
        snapshot: () => source(host).snapshot(),
    }), {
        disposed: { get: () => ended },
        paused: { get: () => held },
        retainUnrendered: {
            value: () => !ended && target.isConnected && !!binding?.owns(),
        },
    });
    try {
        off.push(effectOwnership(target, 'keyboard', host, stop));
        binding = host.bindLayer(target, { y }, host.layer('keyboard'));
        keyboard = createKeyboardSubscription(refresh, host);
        off.push(host.register(target, handle, refresh));
        const resize = new view.ResizeObserver(refresh);
        resize.observe(target);
        off.push(() => resize.disconnect());
        view.addEventListener('resize', refresh);
        off.push(() => view.removeEventListener('resize', refresh));
        refresh();
        return handle;
    }
    catch (error) {
        stop();
        throw error;
    }
}
import { errorCode as joltErrorCode } from '../core/error-code.js'
//# sourceMappingURL=keyboard.js.map