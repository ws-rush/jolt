import { layoutExit, exitBudget } from '../core/layout-exit.js';
import { captureDOMExit, watchDOMRemovals } from './layout-exit.js';
import { borderBox } from './style.js';
import { prepare } from './plan.js';
export function validateLayout(change, options) {
    if (change !== undefined &&
        (typeof change !== 'function' || change.constructor.name === 'AsyncFunction'))
        throw new TypeError(process.env.NODE_ENV !== 'production' ? 'A layout mutation must be synchronous.' : joltErrorCode("JZKG8C0"));
    const { size = 'scale', enter = true, exit: exitInput, maxSnapshotPixels, ...motion } = typeof options === 'object' ? options : {};
    if ((size !== 'scale' && size !== false) || typeof enter !== 'boolean')
        throw new TypeError(process.env.NODE_ENV !== 'production' ? 'Invalid layout size/enter option.' : joltErrorCode("JSOYM5Z"));
    if (typeof options === 'object' &&
        ['relative', 'layer', 'stagger', 'repeat', 'repeatType', 'repeatDelay'].some((key) => key in options))
        throw new TypeError(process.env.NODE_ENV !== 'production' ? 'A layout change covers one layout pass; use playback timelines for repetition.' : joltErrorCode("JRGT8BA"));
    const transition = typeof options === 'string' ? options : motion;
    prepare({ x: [0, 1] }, transition, new Map(), 1);
    return {
        size,
        enter,
        transition,
        exit: layoutExit(exitInput),
        budget: exitBudget(maxSnapshotPixels),
    };
}
export class LayoutOperation {
    layer;
    container;
    host;
    finished;
    resolve;
    reject;
    ended = false;
    pending = true;
    started;
    held = new Map();
    before = new Map();
    leases = new Map();
    targets = new Set();
    translations = new Map();
    exits = new Map();
    stopRemovals;
    stopPreference;
    reinsert;
    pixels = 0;
    hidden = () => {
        if (this.container.ownerDocument.hidden)
            this.stop();
    };
    resized = () => this.stop();
    options;
    task = { read: () => this.run() };
    constructor(layer, container, change, options, host, previous) {
        this.layer = layer;
        this.container = container;
        this.host = host;
        this.started = container.ownerDocument.defaultView.performance.now();
        this.options = validateLayout(change, options);
        this.finished = new Promise((resolve, reject) => {
            this.resolve = resolve;
            this.reject = reject;
        });
        void this.finished.catch(() => { });
        for (const target of this.children()) {
            const snapshot = this.measure(target);
            if (snapshot) {
                // The previous FLIP may still be scaling a new layout box. Capture that
                // displayed size before retiring its private contribution.
                const scale = previous && !previous.ended ? previous.host.scale(target) : { x: 1, y: 1 };
                snapshot.width *= scale.x;
                snapshot.height *= scale.y;
                this.before.set(target, snapshot);
            }
        }
        previous?.stop();
        try {
            for (const target of this.before.keys())
                this.leases.set(target, host.geometry(target));
            if (this.options.exit && !host.reduced()) {
                this.stopRemovals = watchDOMRemovals(container, (target) => this.captureExit(target));
                const view = container.ownerDocument.defaultView;
                this.reinsert = new view.MutationObserver(() => {
                    for (const [target, exit] of this.exits)
                        if (target.isConnected)
                            this.dropExit(target, exit);
                });
                this.reinsert.observe(container.ownerDocument.documentElement, {
                    childList: true,
                    subtree: true,
                });
                this.stopPreference = host.preference(() => {
                    if (host.reduced())
                        this.stop();
                });
                container.ownerDocument.addEventListener('visibilitychange', this.hidden);
                view.addEventListener('resize', this.resized);
            }
            const result = change?.();
            if (result && typeof result.then === 'function')
                throw new TypeError(process.env.NODE_ENV !== 'production' ? 'A layout mutation must not return a promise.' : joltErrorCode("JPMPWAH"));
            // Restore an already-held branch in the same task as a synchronous reflow.
            // The normal read below also accounts for framework writes before paint.
            for (const [target, before] of this.before)
                if (host.heldForDrag(target))
                    this.anchor(target, before);
            // A frame boundary admits framework microtasks, then measures before presentation.
            host.scheduler.add(this.task);
        }
        catch (error) {
            this.fail(error);
            throw error;
        }
    }
    translation(target) {
        return this.translations.get(target);
    }
    hasTranslation(target) {
        return this.translations.has(target) || this.held.has(target);
    }
    claimPending(target, contactTime) {
        if (!this.pending || this.ended)
            return;
        let before = this.before.get(target);
        if (!before)
            return;
        // A layout started by this very contact captured the pose hit by the pointer.
        // An older pending pass must respect the geometry hit-tested at admission.
        if (contactTime > this.started) {
            before = this.measure(target);
            if (!before)
                return;
            this.before.set(target, before);
        }
        this.anchor(target, before);
    }
    releaseDrag(target) {
        const resume = this.held.get(target);
        this.held.delete(target);
        const translation = this.translations.get(target);
        if (target.parentElement !== this.container) {
            resume?.(false);
            if (this.targets.delete(target))
                this.host.clear(target);
            this.translations.delete(target);
        }
        else if (resume)
            resume(true);
        else
            translation?.play();
    }
    anchor(target, before) {
        if (target.parentElement !== this.container)
            return false;
        if (this.held.has(target))
            this.host.set(target, { x: 0, y: 0 });
        const after = this.measure(target);
        if (!after ||
            (this.options.size &&
                (before.width !== after.width || before.height !== after.height)))
            return false;
        const rtl = target.ownerDocument.defaultView.getComputedStyle(target).direction === 'rtl';
        const dx = (rtl ? before.rect.right - after.rect.right : before.rect.left - after.rect.left) +
            (after.drag?.x ?? 0) -
            (before.drag?.x ?? 0);
        const dy = before.rect.top - after.rect.top + (after.drag?.y ?? 0) - (before.drag?.y ?? 0);
        // Admission only supports an unscaled, unrotated rendered coordinate root.
        this.host.set(target, { x: dx, y: dy });
        this.targets.add(target);
        this.held.set(target, undefined);
        return true;
    }
    untilReleased(target) {
        return new Promise((resolve, reject) => {
            this.held.set(target, (resume) => {
                if (!resume || !target.isConnected)
                    return resolve(false);
                try {
                    const motion = this.host.animate(target, { x: 0, y: 0 }, this.options.transition);
                    this.translations.set(target, motion);
                    void motion.finished.then(resolve, reject);
                }
                catch (error) {
                    reject(error);
                }
            });
        });
    }
    captureExit(target) {
        if (!this.before.has(target) ||
            this.exits.has(target) ||
            this.pixels >= this.options.budget)
            return;
        const copy = captureDOMExit(target, this.options.budget - this.pixels);
        if (copy) {
            this.pixels += copy.pixels;
            this.exits.set(target, { copy });
        }
    }
    dropExit(target, exit) {
        this.exits.delete(target);
        exit.animation?.stop();
        this.host.release(exit.copy.element);
        exit.copy.dispose();
    }
    children() {
        const view = this.container.ownerDocument.defaultView;
        return [...this.container.children].filter((child) => child instanceof view.HTMLElement);
    }
    measure(target) {
        const rect = target.getBoundingClientRect(), box = borderBox(target);
        if (!rect.width || !rect.height || !box.width || !box.height)
            return;
        return { rect, ...box, drag: this.host.dragPosition(target) };
    }
    run() {
        if (this.ended)
            return;
        this.pending = false;
        this.stopRemovals?.();
        this.stopRemovals = undefined;
        if (!this.container.isConnected) {
            this.finish(false);
            return;
        }
        try {
            const entries = this.children().map((target) => ({
                target,
                after: this.measure(target),
                before: this.before.get(target),
            }));
            const handles = [];
            const heldFinishes = [];
            for (const [target, exit] of this.exits) {
                if (target.isConnected || this.host.reduced()) {
                    this.dropExit(target, exit);
                    continue;
                }
                const motion = this.options.exit;
                exit.animation = this.host.animate(exit.copy.element, {
                    x: motion.x,
                    y: motion.y,
                    scaleX: motion.scale,
                    scaleY: motion.scale,
                    opacity: motion.opacity,
                }, this.options.transition);
                handles.push(exit.animation);
            }
            for (const { target, after, before } of entries) {
                if (!after)
                    continue;
                if (this.host.heldForDrag(target)) {
                    if (before && this.anchor(target, before))
                        heldFinishes.push(this.untilReleased(target));
                    continue;
                }
                if (!this.leases.has(target))
                    this.leases.set(target, this.host.geometry(target));
                if (!before) {
                    if (this.options.enter) {
                        this.targets.add(target);
                        this.host.set(target, { opacity: 0 });
                        handles.push(this.host.animate(target, { opacity: 1 }, this.options.transition));
                    }
                    continue;
                }
                const sx = this.options.size ? before.width / after.width : 1;
                const sy = this.options.size ? before.height / after.height : 1;
                this.targets.add(target);
                this.host.set(target, { x: 0, y: 0, scaleX: sx, scaleY: sy });
                // Measure the scaled pose at its actual CSS origin. This accounts for
                // application rotation/scale and noncentral pivots without guessing matrices.
                const posed = target.getBoundingClientRect();
                const rtl = target.ownerDocument.defaultView.getComputedStyle(target).direction === 'rtl';
                const dx = this.options.size === false
                    ? rtl
                        ? before.rect.right - posed.right
                        : before.rect.left - posed.left
                    : (before.rect.left + before.rect.right - posed.left - posed.right) / 2;
                const dy = this.options.size === false
                    ? before.rect.top - posed.top
                    : (before.rect.top + before.rect.bottom - posed.top - posed.bottom) / 2;
                const inverse = this.host.basis(target).inverse();
                const x = inverse.a * dx + inverse.c * dy, y = inverse.b * dx + inverse.d * dy;
                if (![x, y, sx, sy].every(Number.isFinite))
                    throw new Error(process.env.NODE_ENV !== 'production' ? 'Layout inversion requires an invertible transform.' : joltErrorCode("J6VLXCB"));
                this.host.set(target, { x, y, scaleX: sx, scaleY: sy });
                const animation = this.host.animate(target, { x: 0, y: 0, scaleX: 1, scaleY: 1 }, this.options.transition);
                if (sx === 1 && sy === 1)
                    this.translations.set(target, animation);
                handles.push(animation);
            }
            void Promise.all([
                ...handles.map((handle) => handle.finished),
                ...heldFinishes,
            ]).then((results) => this.finish(results.every(Boolean)), (error) => this.fail(error));
        }
        catch (error) {
            this.fail(error);
        }
    }
    cleanup() {
        this.stopRemovals?.();
        this.stopRemovals = undefined;
        this.stopPreference?.();
        this.stopPreference = undefined;
        this.reinsert?.disconnect();
        this.reinsert = undefined;
        this.container.ownerDocument.removeEventListener('visibilitychange', this.hidden);
        this.container.ownerDocument.defaultView?.removeEventListener('resize', this.resized);
        for (const [target, exit] of this.exits)
            this.dropExit(target, exit);
        this.host.scheduler.remove(this.task);
        for (const target of this.targets)
            this.host.clear(target);
        this.targets.clear();
        this.translations.clear();
        for (const release of this.held.values())
            release?.(false);
        this.held.clear();
        for (const lease of this.leases.values())
            lease.dispose();
        this.leases.clear();
        this.before.clear();
        this.host.forget();
        this.host = undefined;
        this.container = undefined;
    }
    finish(result) {
        if (this.ended)
            return;
        this.ended = true;
        this.cleanup();
        this.resolve(result);
    }
    fail(error) {
        if (this.ended)
            return;
        this.ended = true;
        this.cleanup();
        this.reject(error);
    }
    stop() {
        this.finish(false);
    }
    then(yes, no) {
        return this.finished.then(yes, no);
    }
}
import { errorCode as joltErrorCode } from '../core/error-code.js'
//# sourceMappingURL=layout.js.map