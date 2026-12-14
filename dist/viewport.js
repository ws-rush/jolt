import { ScrollView } from '@nativescript/core';
import { animate, endingValues, startingValues, toView, toViews } from './animate.js';
import { arrivalDelays } from './core/stagger.js';
import { getDriver } from './driver/index.js';
import { stopView } from './engine.js';
import { writeValue } from './properties.js';
const LAYOUT = 'layoutChanged';
const EDGE = 1e-6;
/**
 * Plays an entrance when a view scrolls into its `ScrollView`. Scroll and layout
 * events drive it; nothing runs while the content is still.
 *
 * ```ts
 * const entrance = viewportEnter(cards, 'fadeInUp', { once: false, amount: 0.3 })
 * entrance.dispose()
 * ```
 */
export function viewportEnter(targets, animation = 'fadeInUp', options = {}) {
    if (options === null || typeof options !== 'object')
        throw new TypeError(process.env.NODE_ENV !== 'production' ? 'Expected viewport options.' : joltErrorCode("JS98WCZ"));
    const { transition, once = true, amount = 'some', margin = 0 } = options;
    for (const [key, value] of [
        ['once', options.once],
        ['disabled', options.disabled],
    ])
        if (value !== undefined && typeof value !== 'boolean')
            throw new TypeError(process.env.NODE_ENV !== 'production' ? `${key} must be boolean.` : joltErrorCode("JN51BF3"));
    const share = amount === 'some' ? 0 : amount === 'all' ? 1 : amount;
    if (typeof share !== 'number' || !Number.isFinite(share) || share < 0 || share > 1)
        throw new RangeError(process.env.NODE_ENV !== 'production' ? "Viewport amount must be between 0 and 1, 'some' or 'all'." : joltErrorCode("J0A6AVH"));
    const edges = typeof margin === 'number'
        ? { top: margin, right: margin, bottom: margin, left: margin }
        : { top: 0, right: 0, bottom: 0, left: 0, ...margin };
    if (margin === null ||
        Object.values(edges).some((edge) => typeof edge !== 'number' || !Number.isFinite(edge)))
        throw new TypeError(process.env.NODE_ENV !== 'production' ? 'Viewport margin must be finite DIPs.' : joltErrorCode("JO02ON4"));
    const given = options.root ? toView(options.root) : undefined;
    const views = toViews(targets);
    const { stagger, ...rest } = typeof transition === 'object' ? transition : {};
    const properties = [...startingValues(animation, transition).keys()];
    const ends = endingValues(animation, transition);
    const states = views.map((view) => ({
        view,
        chain: [],
        scrollers: [],
        stale: true,
        visible: false,
        done: false,
    }));
    const byView = new Map(states.map((state) => [state.view, state]));
    const regions = new Map();
    let disposed = false;
    let suspended = false;
    let disabled = options.disabled ?? false;
    let queued = false;
    const active = () => !disposed && !suspended && !disabled;
    const settle = (state, complete = false) => {
        const playing = state.animation;
        state.animation = undefined;
        if (playing) {
            playing.stop();
            stopView(state.view, properties);
            for (const [property, value] of ends)
                if (value !== null)
                    writeValue(state.view, property, value);
            getDriver().sync?.(state.view);
        }
        if (complete)
            state.done = true;
    };
    const evaluate = (region) => {
        const left = -edges.left;
        const top = -edges.top;
        const right = region.width + edges.right;
        const bottom = region.height + edges.bottom;
        const area = Math.max(0, right - left) * Math.max(0, bottom - top);
        const entering = [];
        for (const state of states) {
            if (state.region !== region)
                continue;
            const { width, height } = state.box ?? { width: 0, height: 0 };
            const x = (state.box?.x ?? 0) - region.x;
            const y = (state.box?.y ?? 0) - region.y;
            const across = Math.min(x + width, right) - Math.max(x, left);
            const down = Math.min(y + height, bottom) - Math.max(y, top);
            const inside = width > 0 && height > 0 && across > 0 && down > 0;
            if (state.visible) {
                if (inside)
                    continue;
                state.visible = false;
                settle(state);
            }
            else if (inside &&
                (across * down) / Math.min(width * height, area) >= share - EDGE) {
                state.visible = true;
                if (!state.animation && !(once && state.done))
                    entering.push(state);
            }
        }
        const delays = arrivalDelays(stagger, entering.length);
        entering.forEach((state, index) => {
            const playing = animate(state.view, animation, typeof transition === 'string'
                ? transition
                : {
                    ...rest,
                    delay: (rest.delay ?? 0) + delays[index],
                });
            state.animation = playing;
            void playing.finished.then((completed) => {
                if (state.animation !== playing)
                    return;
                state.animation = undefined;
                if (completed)
                    state.done = true;
                if (once && state.done)
                    detach(state);
                else if (state.stale)
                    schedule();
            });
        });
    };
    const measure = () => {
        queued = false;
        if (!active())
            return;
        const changed = new Set();
        for (const state of states) {
            const region = state.region;
            if (!region || !state.stale || state.animation)
                continue;
            const at = state.view.getLocationRelativeTo(region.root);
            const scroller = region.root;
            const size = region.root.getActualSize();
            region.x = scroller.horizontalOffset ?? 0;
            region.y = scroller.verticalOffset ?? 0;
            region.width = size.width;
            region.height = size.height;
            state.stale = false;
            state.box = at && {
                x: at.x + region.x,
                y: at.y + region.y,
                ...state.view.getActualSize(),
            };
            changed.add(region);
        }
        for (const region of changed)
            evaluate(region);
    };
    const schedule = () => {
        if (queued || !active())
            return;
        queued = true;
        void Promise.resolve().then(measure);
    };
    const onLayout = (event) => {
        const moved = event.object;
        for (const state of states)
            if (state.region && (state.view === moved || state.chain.includes(moved)))
                state.stale = true;
        schedule();
    };
    const onInnerScroll = (event) => {
        const moved = event.object;
        for (const state of states)
            if (state.scrollers.includes(moved))
                state.stale = true;
        schedule();
    };
    const laidOut = (view) => states.some((state) => state.region && (state.view === view || state.chain.includes(view)));
    const scrolled = (view) => states.some((state) => state.region && state.scrollers.includes(view));
    const detach = (state) => {
        const region = state.region;
        if (!region)
            return;
        state.region = undefined;
        for (const view of [state.view, ...state.chain])
            if (!laidOut(view))
                view.off(LAYOUT, onLayout);
        for (const view of state.scrollers)
            if (!scrolled(view))
                view.off(ScrollView.scrollEvent, onInnerScroll);
        state.chain = [];
        state.scrollers = [];
        state.box = undefined;
        if (--region.count > 0)
            return;
        regions.delete(region.root);
        region.root.off(ScrollView.scrollEvent, region.onScroll);
    };
    const attach = (state) => {
        if (state.region || !state.view.isLoaded || (once && state.done))
            return;
        const chain = [];
        const scrollers = [];
        let root;
        for (let parent = state.view.parent; parent; parent = parent.parent) {
            chain.push(parent);
            root = parent;
            if (given ? parent === given : parent instanceof ScrollView)
                break;
            if (parent instanceof ScrollView)
                scrollers.push(parent);
        }
        if (!root)
            return;
        let region = regions.get(root);
        if (!region) {
            const made = {
                root,
                count: 0,
                x: 0,
                y: 0,
                width: 0,
                height: 0,
                onScroll(event) {
                    const { scrollX, scrollY } = event;
                    made.x = scrollX ?? made.x;
                    made.y = scrollY ?? made.y;
                    if (active())
                        evaluate(made);
                },
            };
            regions.set(root, (region = made));
            root.on(ScrollView.scrollEvent, made.onScroll);
        }
        region.count++;
        for (const view of [state.view, ...chain])
            if (!laidOut(view))
                view.on(LAYOUT, onLayout);
        for (const view of scrollers)
            if (!scrolled(view))
                view.on(ScrollView.scrollEvent, onInnerScroll);
        state.region = region;
        state.chain = chain;
        state.scrollers = scrollers;
        state.stale = true;
    };
    const onLoaded = (event) => {
        const state = byView.get(event.object);
        if (!state || !active())
            return;
        attach(state);
        schedule();
    };
    const onUnloaded = (event) => {
        const state = byView.get(event.object);
        if (!state)
            return;
        detach(state);
        state.visible = false;
        state.animation = undefined;
    };
    const observe = () => {
        if (!active())
            return;
        for (const state of states)
            attach(state);
        schedule();
    };
    const interrupt = (complete = false) => {
        for (const state of states) {
            detach(state);
            settle(state, complete && state.visible);
            state.visible = false;
        }
    };
    for (const view of views) {
        view.on('loaded', onLoaded);
        view.on('unloaded', onUnloaded);
    }
    observe();
    return {
        get disposed() {
            return disposed;
        },
        get suspended() {
            return suspended;
        },
        get pending() {
            return states.filter((state) => state.animation).length;
        },
        get completed() {
            return states.filter((state) => state.done).length;
        },
        update(next) {
            if (disposed)
                throw new Error(process.env.NODE_ENV !== 'production' ? 'Viewport entrance is disposed.' : joltErrorCode("JVARR4E"));
            if (!next || typeof next.disabled !== 'boolean')
                throw new TypeError(process.env.NODE_ENV !== 'production' ? 'disabled must be boolean.' : joltErrorCode("J8O7X4J"));
            if (disabled === next.disabled)
                return;
            disabled = next.disabled;
            if (disabled)
                interrupt(true);
            else
                observe();
        },
        refresh() {
            if (!active())
                return;
            for (const state of states) {
                const { visible } = state;
                detach(state);
                attach(state);
                state.visible = visible && !!state.region;
            }
            schedule();
        },
        suspend() {
            if (disposed || suspended)
                return;
            suspended = true;
            interrupt();
        },
        resume() {
            if (disposed || !suspended)
                return;
            suspended = false;
            observe();
        },
        dispose() {
            if (disposed)
                return;
            disposed = true;
            interrupt();
            for (const view of views) {
                view.off('loaded', onLoaded);
                view.off('unloaded', onUnloaded);
            }
        },
    };
}
import { errorCode as joltErrorCode } from './core/error-code.js'
//# sourceMappingURL=viewport.js.map