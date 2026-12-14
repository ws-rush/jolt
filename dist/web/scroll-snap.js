import { sampleCurve } from '../core/scroll-interaction.js';
/** Scroll snapping and `scrollend`: the browser moves the content itself. */
export function nativeScrollSnap(view) {
    return ('onscrollend' in view &&
        !!view.CSS?.supports?.('scroll-snap-type', 'y mandatory') &&
        !!view.CSS.supports('overscroll-behavior', 'contain'));
}
/** Scroll timelines with ranges, which keep derived values off the main thread. */
export function scrollTimelines(view) {
    return (typeof view.ScrollTimeline ===
        'function' && !!view.CSS?.supports?.('animation-range-start', '1px'));
}
/** Logical scroll offsets from the start edge, so right-to-left content reads the same. */
export class ScrollAxis {
    scroller;
    axis;
    constructor(scroller, axis) {
        this.scroller = scroller;
        this.axis = axis;
    }
    get rtl() {
        return (this.axis === 'x' &&
            this.scroller.ownerDocument.defaultView.getComputedStyle(this.scroller)
                .direction === 'rtl');
    }
    get max() {
        const s = this.scroller;
        return Math.max(0, this.axis === 'y' ? s.scrollHeight - s.clientHeight : s.scrollWidth - s.clientWidth);
    }
    get size() {
        return this.axis === 'y' ? this.scroller.clientHeight : this.scroller.clientWidth;
    }
    read() {
        const s = this.scroller;
        return this.axis === 'y' ? s.scrollTop : Math.abs(s.scrollLeft);
    }
    write(offset, behavior = 'instant') {
        const s = this.scroller;
        if (this.axis === 'y')
            s.scrollTo({ top: offset, behavior });
        else
            s.scrollTo({ left: this.rtl ? -offset : offset, behavior });
    }
    /** Where an element starts along the axis, in scroll content coordinates. */
    start(element) {
        const s = this.scroller, box = s.getBoundingClientRect(), rect = element.getBoundingClientRect();
        if (this.axis === 'y')
            return rect.top - box.top - s.clientTop + s.scrollTop;
        return this.rtl
            ? box.left + s.clientLeft + s.clientWidth - rect.right + Math.abs(s.scrollLeft)
            : rect.left - box.left - s.clientLeft + s.scrollLeft;
    }
    extent(element) {
        const rect = element.getBoundingClientRect();
        return this.axis === 'y' ? rect.height : rect.width;
    }
}
/** Library-owned snap positions inside a scroll container, one per offset. */
export class SnapMarkers {
    axis;
    root;
    nodes = [];
    constructor(axis, offsets) {
        this.axis = axis;
        const document = axis.scroller.ownerDocument;
        this.root = document.createElement('div');
        this.root.setAttribute('aria-hidden', 'true');
        this.root.dataset.joltSnap = '';
        this.root.style.cssText =
            'position:absolute;inset-block-start:0;inset-inline-start:0;width:0;height:0;pointer-events:none;';
        axis.scroller.append(this.root);
        this.update(offsets);
    }
    /**
     * Browsers remember which marker the scroller rests on and return to it after layout
     * changes, so a marker that keeps its offset keeps its node.
     */
    update(offsets) {
        const document = this.root.ownerDocument;
        const placed = new Map(this.nodes.map((node) => [node, Number.parseFloat(this.offsetOf(node))]));
        const kept = offsets.map((offset) => {
            const node = [...placed].find(([, at]) => at === offset)?.[0];
            if (node)
                placed.delete(node);
            return node;
        });
        this.nodes = kept.map((node) => {
            if (node)
                return node;
            const spare = placed.keys().next().value;
            if (spare) {
                placed.delete(spare);
                return spare;
            }
            const created = document.createElement('div');
            created.style.cssText =
                'position:absolute;width:1px;height:1px;scroll-snap-align:start;pointer-events:none;';
            this.root.append(created);
            return created;
        });
        for (const node of placed.keys())
            node.remove();
        offsets.forEach((offset, i) => {
            const style = this.nodes[i].style;
            if (this.axis.axis === 'y') {
                style.top = `${offset}px`;
                style.insetInlineStart = '0px';
            }
            else {
                style.insetInlineStart = `${offset}px`;
                style.top = '0px';
            }
        });
    }
    offsetOf(node) {
        return this.axis.axis === 'y' ? node.style.top : node.style.insetInlineStart;
    }
    indexOf(node) {
        return this.nodes.indexOf(node);
    }
    dispose() {
        this.root.remove();
        this.nodes = [];
    }
}
const spatial = (property) => property !== 'opacity';
function frame(bindings, value, baseline, depth) {
    const pose = {
        x: 0,
        y: 0,
        scaleX: 1,
        scaleY: 1,
        rotate: 0,
        rotateX: 0,
        rotateY: 0,
    };
    const keyframe = {};
    let moved = false;
    for (const binding of bindings) {
        const output = sampleCurve(binding.curve, value);
        if (binding.property === 'opacity')
            keyframe.opacity = String(output);
        else {
            moved = true;
            if (binding.property === 'scale')
                pose.scaleX = pose.scaleY = output;
            else
                pose[binding.property] = output;
        }
    }
    if (moved) {
        const turn = depth ? ` rotateY(${pose.rotateY}deg) rotateX(${pose.rotateX}deg)` : '';
        keyframe.transform =
            `${baseline} translate(${pose.x}px, ${pose.y}px) rotate(${pose.rotate}deg)${turn} scale(${pose.scaleX}, ${pose.scaleY})`.trim();
    }
    return keyframe;
}
/**
 * Curves over a drag value, played by scroll offset: `offset = end - value`. On a
 * scroll timeline the compositor samples them; otherwise one frame per scroll event.
 */
export class ScrollBindings {
    view;
    axis;
    targets;
    reduced;
    execution;
    animations = [];
    styles = new Map();
    frameRequest = 0;
    end = 0;
    length = 1;
    baselines = new Map();
    listener = () => {
        if (!this.frameRequest)
            this.frameRequest = this.view.requestAnimationFrame(() => {
                this.frameRequest = 0;
                this.paint();
            });
    };
    constructor(view, axis, targets, reduced, timelines = scrollTimelines(view)) {
        this.view = view;
        this.axis = axis;
        this.targets = targets;
        this.reduced = reduced;
        this.execution = timelines ? 'scroll-timeline' : 'scheduler';
        for (const target of targets.keys()) {
            const current = view.getComputedStyle(target).transform;
            this.baselines.set(target, current && current !== 'none' ? current : '');
        }
        if (this.execution === 'scheduler')
            axis.scroller.addEventListener('scroll', this.listener, { passive: true });
    }
    active(bindings) {
        return this.reduced ? bindings.filter((b) => !spatial(b.property)) : bindings;
    }
    /** Values from `end - length` to `end` map to offsets from `length` to 0. */
    update(end, length, reduced = this.reduced) {
        this.end = end;
        this.length = Math.max(1, length);
        this.reduced = reduced;
        if (this.execution === 'scheduler')
            return this.paint();
        for (const animation of this.animations.splice(0))
            animation.cancel();
        const Timeline = this.view.ScrollTimeline;
        for (const [target, all] of this.targets) {
            const bindings = this.active(all);
            if (!bindings.length)
                continue;
            const depth = bindings.some((b) => b.property === 'rotateX' || b.property === 'rotateY');
            const values = [
                ...new Set(bindings.flatMap((b) => b.curve.map(([value]) => value))),
            ].sort((a, b) => b - a);
            const frames = values
                .map((value) => ({
                ...frame(bindings, value, this.baselines.get(target), depth),
                offset: Math.min(1, Math.max(0, (end - value) / this.length)),
            }))
                .filter((keyframe, i, all) => i === 0 || keyframe.offset !== all[i - 1].offset);
            if (frames[0].offset > 0)
                frames.unshift({ ...frames[0], offset: 0 });
            if (frames.at(-1).offset < 1)
                frames.push({ ...frames.at(-1), offset: 1 });
            const animation = new this.view.Animation(new this.view.KeyframeEffect(target, frames, {
                duration: 'auto',
                fill: 'both',
                easing: 'linear',
            }), new Timeline({
                source: this.axis.scroller,
                axis: this.axis.axis === 'y' ? 'y' : 'inline',
            }));
            // Chrome 133 on Android reads a bare px range in device pixels; calc() keeps CSS px.
            animation.rangeStart = '0%';
            animation.rangeEnd = `calc(0% + ${this.length}px)`;
            animation.play();
            void animation.finished.catch(() => { });
            this.animations.push(animation);
        }
    }
    paint() {
        const value = this.end - this.axis.read();
        for (const [target, all] of this.targets) {
            const bindings = this.active(all);
            const depth = all.some((b) => b.property === 'rotateX' || b.property === 'rotateY');
            const next = frame(bindings, value, this.baselines.get(target), depth);
            const owned = this.styles.get(target) ?? new Map();
            this.styles.set(target, owned);
            for (const property of ['transform', 'opacity']) {
                const written = next[property];
                if (written === undefined) {
                    if (owned.has(property)) {
                        target.style.setProperty(property, owned.get(property));
                        owned.delete(property);
                    }
                    continue;
                }
                if (!owned.has(property))
                    owned.set(property, target.style.getPropertyValue(property));
                target.style.setProperty(property, written);
            }
        }
    }
    dispose() {
        this.axis.scroller.removeEventListener('scroll', this.listener);
        if (this.frameRequest)
            this.view.cancelAnimationFrame(this.frameRequest);
        for (const animation of this.animations.splice(0))
            animation.cancel();
        for (const [target, owned] of this.styles)
            for (const [property, before] of owned)
                if (before)
                    target.style.setProperty(property, before);
                else
                    target.style.removeProperty(property);
        this.styles.clear();
    }
}
/**
 * Scrolls started from script. Browsers re-snap after snap geometry or overflow
 * changes, which cancels a smooth scroll begun in the same frame, so those wait a frame.
 * A smooth scroll in flight is always retargeted, since a scroll to where it already is
 * may not cancel it. One that ends or stalls short of its target without input on the
 * scroller resumes, and lands after two tries. Input hands the position back to the
 * user; while a scroll still waits for its frame, only input that moves the scroller
 * does. A waiting scroll can hold its origin against other scrolls, such as the browser
 * revealing a focused element. `resume` runs once the scroll is over, to restore
 * snapping that would otherwise override it.
 */
export class ProgramScroll {
    axis;
    landed;
    timer = 0;
    frame = 0;
    target;
    tries = 0;
    stray = Number.NaN;
    resume;
    pending;
    deferred;
    listening = false;
    origin = Number.NaN;
    hold = false;
    touched;
    constructor(axis, landed) {
        this.axis = axis;
        this.landed = landed;
    }
    get view() {
        return this.axis.scroller.ownerDocument.defaultView;
    }
    /** From the call until the scroll is over. */
    get active() {
        return this.target !== undefined;
    }
    /** Snap points or overflow changed in this frame. `restart` waits the full two frames. */
    changed(restart = false) {
        if (this.frame && !restart)
            return;
        const view = this.view;
        if (this.frame)
            view.cancelAnimationFrame(this.frame);
        this.frame = view.requestAnimationFrame(() => {
            this.frame = view.requestAnimationFrame(() => {
                this.frame = 0;
                const pending = this.pending;
                this.pending = undefined;
                pending?.();
            });
        });
    }
    /**
     * Returns false when the scroll already ended. With `hold`, a scroll waits two full
     * frames and the tasks queued before them, such as a browser's deferred reveal of a
     * newly focused element, and keeps the scroller where it was unless input moves it.
     */
    to(offset, behavior, resume, hold = false) {
        const flying = this.target !== undefined;
        this.deferred?.(true);
        this.finish();
        if (behavior === 'smooth' && (this.frame || hold)) {
            if (hold)
                this.changed(true);
            this.resume = resume;
            this.target = offset;
            this.pending = hold
                ? () => {
                    this.pending = () => this.start(offset, 0);
                    this.timer = this.view.setTimeout(() => {
                        this.timer = 0;
                        const pending = this.pending;
                        this.pending = undefined;
                        pending?.();
                    });
                }
                : () => this.start(offset, 0);
            this.origin = this.axis.read();
            this.hold = hold;
            this.listen(true);
            return true;
        }
        if (behavior === 'instant' ||
            (!flying && Math.abs(this.axis.read() - offset) < 0.5)) {
            this.axis.write(offset);
            resume?.();
            return false;
        }
        this.resume = resume;
        this.start(offset, 0);
        return true;
    }
    /** Moves a scroll in progress to a new target, keeping what it restores. */
    retarget(offset) {
        if (this.target === undefined)
            return false;
        this.target = offset;
        if (this.pending || this.frame) {
            if (!this.hold)
                this.origin = this.axis.read();
            this.pending = () => this.start(offset, 0);
        }
        else
            this.start(offset, 0);
        return true;
    }
    start(offset, tries) {
        const view = this.view;
        if (this.timer)
            view.clearTimeout(this.timer);
        this.touched = undefined;
        this.target = offset;
        this.tries = tries;
        this.listen(true);
        this.axis.write(offset, 'smooth');
        let last = Number.NaN;
        const check = () => {
            this.timer = 0;
            const now = this.axis.read();
            if (Math.abs(now - offset) > 1.5 && now !== last) {
                last = now;
                this.timer = view.setTimeout(check, 250);
            }
            else if (this.ended())
                this.landed();
        };
        this.timer = view.setTimeout(check, 1000);
    }
    /**
     * The index of the stop a settled scroll rests on. One the browser left between
     * stops, as input racing a snap change can, scrolls onto the nearest stop instead,
     * once per resting place so it never fights the browser, and returns undefined.
     */
    rest(offsets, behavior) {
        const offset = this.axis.read();
        let index = 0;
        offsets.forEach((value, i) => {
            if (Math.abs(value - offset) < Math.abs(offsets[index] - offset))
                index = i;
        });
        const target = offsets[index];
        if (target === undefined)
            return;
        if (Math.abs(target - offset) <= 1.5) {
            this.stray = Number.NaN;
            return index;
        }
        if (Math.abs(offset - this.stray) <= 1.5)
            return;
        this.stray = offset;
        if (!this.to(target, behavior))
            return this.rest(offsets, behavior);
    }
    /**
     * Input takes the position back. A wheel or key scroll keeps the resume until it
     * settles, because changing snapping under the browser's own scroll cancels it.
     */
    input = (event) => {
        if (event.defaultPrevented)
            return;
        if (this.pending)
            this.touched = event.type;
        else
            this.yield(event.type);
    };
    yield(type) {
        const resume = this.resume;
        this.resume = undefined;
        this.finish();
        if (!resume)
            return;
        if (type === 'pointerdown')
            resume();
        else
            this.defer(resume);
    }
    /** A scroll before a waiting scroll starts: the user's, or one to undo. */
    moved = () => {
        if (!this.pending || Math.abs(this.axis.read() - this.origin) < 0.5)
            return;
        if (this.touched)
            this.yield(this.touched);
        else if (this.hold)
            this.axis.write(this.origin);
    };
    defer(resume) {
        const scroller = this.axis.scroller, view = this.view;
        let timer = 0;
        const quiet = () => {
            view.clearTimeout(timer);
            timer = view.setTimeout(() => done(true), 150);
        };
        const settled = () => done(true);
        const done = (run) => {
            view.clearTimeout(timer);
            scroller.removeEventListener('scroll', quiet);
            scroller.removeEventListener('scrollend', settled);
            scroller.removeEventListener('pointerdown', settled);
            if (this.deferred === done)
                this.deferred = undefined;
            if (run)
                resume();
        };
        this.deferred?.(true);
        this.deferred = done;
        scroller.addEventListener('scroll', quiet, { passive: true });
        scroller.addEventListener('scrollend', settled);
        scroller.addEventListener('pointerdown', settled, { passive: true });
        quiet();
    }
    listen(on) {
        if (on === this.listening)
            return;
        this.listening = on;
        const scroller = this.axis.scroller;
        for (const type of ['pointerdown', 'wheel', 'keydown'])
            if (on)
                scroller.addEventListener(type, this.input, { passive: true });
            else
                scroller.removeEventListener(type, this.input);
        if (on)
            scroller.addEventListener('scroll', this.moved, { passive: true });
        else
            scroller.removeEventListener('scroll', this.moved);
    }
    /**
     * The browser reported the end of a scroll. Returns false while this scroll is still
     * on its way.
     */
    ended() {
        if (this.pending)
            return false;
        const target = this.target;
        if (target !== undefined && Math.abs(this.axis.read() - target) > 1.5) {
            if (this.tries < 2) {
                this.start(target, this.tries + 1);
                return false;
            }
            this.axis.write(target);
        }
        this.finish();
        return true;
    }
    /** Stops tracking without restoring what the scroll was given to restore. */
    halt() {
        this.deferred?.(false);
        this.resume = undefined;
        this.finish();
    }
    finish() {
        if (this.timer)
            this.view.clearTimeout(this.timer);
        this.timer = 0;
        this.target = undefined;
        this.pending = undefined;
        this.touched = undefined;
        this.hold = false;
        this.listen(false);
        const resume = this.resume;
        this.resume = undefined;
        resume?.();
    }
    dispose() {
        this.halt();
        if (this.frame)
            this.view.cancelAnimationFrame(this.frame);
        this.frame = 0;
    }
}
/**
 * State from the browser's own scrolling: the snap target where `scrollsnapchange`
 * exists, and the settled offset on `scrollend`. Nothing runs while content moves.
 */
export function observeSnaps(scroller, callbacks) {
    const change = (event) => {
        const snap = event;
        const target = snap.snapTargetBlock ?? snap.snapTargetInline;
        if (target)
            callbacks.change?.(target);
    };
    const end = () => callbacks.end();
    scroller.addEventListener('scrollsnapchange', change);
    scroller.addEventListener('scrollend', end);
    return () => {
        scroller.removeEventListener('scrollsnapchange', change);
        scroller.removeEventListener('scrollend', end);
    };
}
/**
 * Mice and pens do not scroll by dragging, so their drags move the offset from script.
 * Touch, wheels and trackpads stay with the browser. `release` receives the offset and
 * its velocity, in offset units per second.
 */
export function mouseScrolling(surface, axis, options) {
    const view = surface.ownerDocument.defaultView;
    const threshold = options.threshold ?? 6;
    let drag;
    let swallow = false;
    const along = (event) => axis.axis === 'y' ? event.clientY : axis.rtl ? -event.clientX : event.clientX;
    const down = (event) => {
        if (drag ||
            event.pointerType === 'touch' ||
            event.button !== 0 ||
            !options.accepts(event))
            return;
        drag = {
            id: event.pointerId,
            origin: along(event),
            start: axis.read(),
            moving: false,
            samples: [],
        };
    };
    const move = (event) => {
        if (!drag || event.pointerId !== drag.id)
            return;
        const delta = along(event) - drag.origin;
        if (!drag.moving) {
            if (Math.abs(delta) < threshold)
                return;
            drag.moving = true;
            surface.setPointerCapture(event.pointerId);
            options.begin();
        }
        const offset = Math.min(axis.max, Math.max(0, drag.start - delta));
        axis.write(offset);
        drag.samples.push({ time: event.timeStamp, offset });
        if (drag.samples.length > 8)
            drag.samples.shift();
    };
    const up = (event) => {
        if (!drag || event.pointerId !== drag.id)
            return;
        if (drag.moving)
            options.measure?.();
        if (!drag)
            return;
        const finished = drag;
        drag = undefined;
        if (surface.hasPointerCapture(event.pointerId))
            surface.releasePointerCapture(event.pointerId);
        if (!finished.moving)
            return;
        swallow = true;
        view.setTimeout(() => (swallow = false));
        const recent = finished.samples.filter((sample) => event.timeStamp - sample.time <= 100);
        const first = recent[0], last = recent.at(-1);
        const velocity = event.type === 'pointerup' && first && last && last.time - first.time > 0
            ? Math.max(-4000, Math.min(4000, ((last.offset - first.offset) / (last.time - first.time)) * 1000))
            : 0;
        options.release(axis.read(), velocity);
    };
    const select = (event) => {
        if (drag)
            event.preventDefault();
    };
    const click = (event) => {
        if (!swallow)
            return;
        swallow = false;
        event.preventDefault();
        event.stopPropagation();
    };
    surface.addEventListener('pointerdown', down);
    surface.addEventListener('pointermove', move);
    surface.addEventListener('pointerup', up);
    surface.addEventListener('pointercancel', up);
    surface.addEventListener('click', click, true);
    surface.addEventListener('selectstart', select);
    return {
        get active() {
            return !!drag?.moving;
        },
        /**
         * Moves a drag in progress with the content, after a layout change. Its release
         * velocity starts again from there.
         */
        shift(delta) {
            if (!drag?.moving)
                return;
            drag.start += delta;
            const last = drag.samples.at(-1);
            const offset = last ? last.offset + delta : axis.read() + delta;
            drag.samples = last ? [{ time: last.time, offset }] : [];
            axis.write(Math.min(axis.max, Math.max(0, offset)));
        },
        dispose() {
            if (drag && surface.hasPointerCapture(drag.id))
                surface.releasePointerCapture(drag.id);
            drag = undefined;
            surface.removeEventListener('pointerdown', down);
            surface.removeEventListener('pointermove', move);
            surface.removeEventListener('pointerup', up);
            surface.removeEventListener('pointercancel', up);
            surface.removeEventListener('click', click, true);
            surface.removeEventListener('selectstart', select);
        },
    };
}
//# sourceMappingURL=scroll-snap.js.map