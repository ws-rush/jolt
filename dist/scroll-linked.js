import { scrollValue, bind, liveValueInput, } from './motion-value.js';
import { nativeScrollAvailable } from './scroll-source.js';
import { readValue } from './properties.js';
import { isColorProperty } from './color.js';
import { isLivePaint } from './live-paint.js';
import { onReducedMotion, reducedMotion } from './config.js';
import { Color, ScrollView, } from '@nativescript/core';
import { animate, toView, expandKeyframes } from './animate.js';
/** Builds one paused animation and scrubs it synchronously on scroll. */
export function scrollLinked(scrollView, target, keyframes, options) {
    const source = toView(scrollView);
    const view = toView(target);
    const range = options?.range;
    if (!Array.isArray(range) ||
        range.length !== 2 ||
        !range.every(Number.isFinite) ||
        !Number.isFinite(range[1] - range[0]) ||
        range[0] === range[1])
        throw new RangeError(process.env.NODE_ENV !== 'production' ? 'Scroll range requires two distinct finite offsets in DIPs.' : joltErrorCode("J29CCV5"));
    const [start, end] = range;
    const axis = options.axis ?? 'y';
    if (axis !== 'x' && axis !== 'y')
        throw new TypeError(process.env.NODE_ENV !== 'production' ? 'Scroll axis must be "x" or "y".' : joltErrorCode("JM72Q45"));
    const frames = expandKeyframes(keyframes);
    const eligible = !('path' in keyframes) &&
        frames.every(([property]) => [
            'x',
            'y',
            'scaleX',
            'scaleY',
            'rotate',
            'rotateX',
            'rotateY',
            'opacity',
        ].includes(property) || isLivePaint(property));
    if (options.execution !== 'javascript' && nativeScrollAvailable() && eligible) {
        const offset = scrollValue(source, {
            axis,
            execution: 'native',
            rowHeight: options.rowHeight,
        });
        let stop, stopDemand, stopReduced;
        let ended = false, installing = false, demanded = false;
        let derived = [];
        const cleanup = () => {
            if (ended)
                return;
            ended = true;
            stopDemand?.();
            stopReduced?.();
            stop?.();
            for (const value of derived)
                value.dispose();
            derived = [];
            offset.dispose();
            source.off('unloaded', cleanup);
            view.off('unloaded', cleanup);
            view.off('loaded', install);
        };
        const install = () => {
            if (ended || !view.isLoaded)
                return;
            installing = true;
            try {
                const bindings = {};
                const next = [];
                for (const [property, keyframes] of frames) {
                    const initial = readValue(view, property);
                    let values = keyframes.map((value) => value ?? initial);
                    if (reducedMotion() && property !== 'opacity' && !isColorProperty(property))
                        values = values.map(() => values.at(-1));
                    const input = values.map((_, i) => start + ((end - start) * i) / (values.length - 1));
                    const value = isColorProperty(property)
                        ? offset.to(input, values.map((value) => new Color(value)))
                        : offset.to(input, values);
                    bindings[property] = value;
                    next.push(value);
                }
                const off = bind(view, bindings);
                stop?.();
                for (const value of derived)
                    value.dispose();
                derived = next;
                stop = off;
            }
            catch (error) {
                cleanup();
                throw error;
            }
            finally {
                installing = false;
            }
        };
        try {
            install();
            stopReduced = onReducedMotion(install);
            stopDemand = liveValueInput(offset).demand((active) => {
                if (active)
                    demanded = true;
                else if (demanded && !installing)
                    cleanup();
            });
            source.on('unloaded', cleanup);
            view.on('unloaded', cleanup);
            view.on('loaded', install);
            return cleanup;
        }
        catch (error) {
            cleanup();
            throw error;
        }
    }
    if (options.execution === 'native')
        throw new Error(process.env.NODE_ENV !== 'production' ? 'These scroll tracks need supported native properties and rebuilt Jolt classes.' : joltErrorCode("J0QSTNE"));
    if (!(source instanceof ScrollView))
        throw new TypeError(process.env.NODE_ENV !== 'production' ? 'The JavaScript fallback requires a NativeScript ScrollView.' : joltErrorCode("JJGEV4S"));
    const animation = animate(view, keyframes, { duration: 1000, ease: 'linear' });
    animation.pause();
    let disposed = false;
    let previous;
    const update = (offset) => {
        if (disposed || !Number.isFinite(offset))
            return;
        const progress = Math.max(0, Math.min(1, (offset - start) / (end - start)));
        if (progress === previous)
            return;
        animation.progress = progress;
        previous = progress;
    };
    const current = () => update(axis === 'x' ? source.horizontalOffset : source.verticalOffset);
    const onScroll = (event) => {
        const scroll = event;
        update(axis === 'x' ? scroll.scrollX : scroll.scrollY);
    };
    const cleanup = () => {
        if (disposed)
            return;
        disposed = true;
        source.off(ScrollView.scrollEvent, onScroll);
        source.off('loaded', current);
        source.off('unloaded', cleanup);
        view.off('loaded', current);
        view.off('unloaded', cleanup);
        animation.stop();
    };
    source.on(ScrollView.scrollEvent, onScroll);
    source.on('loaded', current);
    source.on('unloaded', cleanup);
    view.on('loaded', current);
    view.on('unloaded', cleanup);
    void animation.finished.then(cleanup);
    current();
    return cleanup;
}
import { errorCode as joltErrorCode } from './core/error-code.js'
//# sourceMappingURL=scroll-linked.js.map