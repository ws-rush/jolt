import { FlexboxLayout, GridLayout, StackLayout, View, unsetValue, } from '@nativescript/core';
import { layout } from '@nativescript/core/utils/layout-helper';
const overlays = new WeakMap();
/** One live tree: speculative measurement never lays out or duplicates its views. */
export function sizeLayout(view, axes, replacing = [], read = () => view.getActualSize()) {
    const validateParent = () => {
        const parent = view.parent;
        if (!view.isLoaded)
            return;
        if (parent instanceof FlexboxLayout) {
            if (!['row', 'column'].includes(parent.flexDirection) ||
                parent.flexWrap !== 'nowrap')
                throw new TypeError(process.env.NODE_ENV !== 'production' ? 'animateSize supports non-wrapping row/column FlexboxLayout parents.' : joltErrorCode("JCUK7GH"));
            const mainAxis = parent.flexDirection === 'row' ? 'width' : 'height';
            if (axes.includes(mainAxis) &&
                (FlexboxLayout.getFlexGrow(view) !== 0 || FlexboxLayout.getFlexShrink(view) !== 0))
                throw new TypeError(process.env.NODE_ENV !== 'production' ? 'Animating the flex main axis requires flexGrow=0 and flexShrink=0 on that child; siblings can flex.' : joltErrorCode("J0Q5QBD"));
            return;
        }
        if (!(parent instanceof StackLayout) && !(parent instanceof GridLayout))
            throw new TypeError(process.env.NODE_ENV !== 'production' ? 'animateSize needs a child of StackLayout or GridLayout, or a supported FlexboxLayout.' : joltErrorCode("J3FKBPV"));
    };
    validateParent();
    const style = view.style;
    for (const axis of axes) {
        const initial = view[axis];
        if (typeof initial === 'object' &&
            initial !== null &&
            (initial.unit === 'dip' || initial.unit === 'px'))
            dimension(initial.value, `initial ${axis}`);
        else
            dimension(initial, `initial ${axis}`);
        const key = `keyframe:${axis}`;
        if (!replacing.includes(axis) &&
            style[key] !== unsetValue &&
            style[key] !== undefined)
            throw new Error(process.env.NODE_ENV !== 'production' ? `animateSize cannot own ${axis} during a CSS keyframe animation.` : joltErrorCode("J07269F"));
    }
    let writing = false;
    let disposed = false;
    let claimed = false;
    const identity = {};
    const claim = () => {
        if (claimed || disposed)
            return;
        claimed = true;
        const current = overlays.get(view) ?? new Map();
        for (const axis of axes)
            current.set(axis, identity);
        overlays.set(view, current);
    };
    const owns = (axis) => overlays.get(view)?.get(axis) === identity;
    let releaseHooks = () => { };
    const write = (values) => {
        if (disposed)
            return;
        claim();
        writing = true;
        try {
            for (const axis of axes)
                if (owns(axis) && values[axis] !== undefined)
                    style[`keyframe:${axis}`] = bounded(view, axis, values[axis]);
        }
        finally {
            writing = false;
        }
    };
    const clear = () => {
        writing = true;
        try {
            for (const axis of axes)
                if (owns(axis))
                    style[`keyframe:${axis}`] = unsetValue;
        }
        finally {
            writing = false;
        }
    };
    const root = () => {
        let node = view;
        while (node.parent instanceof View && node.parent.typeName !== 'Page')
            node = node.parent;
        return node;
    };
    const specs = (node) => {
        // Core's last layout allocation excludes transforms; UIView.frame does not.
        const cached = [node._oldLeft, node._oldTop, node._oldRight, node._oldBottom];
        const bounds = cached.every((value) => Number.isFinite(value)) &&
            cached[2] > cached[0] &&
            cached[3] > cached[1]
            ? { left: cached[0], top: cached[1], right: cached[2], bottom: cached[3] }
            : node._getCurrentLayoutBounds();
        return {
            bounds,
            width: node._currentWidthMeasureSpec ??
                layout.makeMeasureSpec(Math.max(0, bounds.right - bounds.left), layout.EXACTLY),
            height: node._currentHeightMeasureSpec ??
                layout.makeMeasureSpec(Math.max(0, bounds.bottom - bounds.top), layout.EXACTLY),
        };
    };
    const measure = () => {
        validateParent();
        const node = root();
        const spec = specs(node);
        view.requestLayout();
        node.measure(spec.width, spec.height);
        return { node, ...spec };
    };
    return {
        read,
        write,
        ready() {
            const { bounds } = specs(root());
            return bounds.right > bounds.left && bounds.bottom > bounds.top;
        },
        measure(destination) {
            const held = Object.fromEntries(axes.map((axis) => [axis, style[`keyframe:${axis}`]]));
            try {
                write(destination);
                measure();
                const dip = layout.toDeviceIndependentPixels;
                return {
                    width: dip(view.getMeasuredWidth()),
                    height: dip(view.getMeasuredHeight()),
                };
            }
            finally {
                writing = true;
                try {
                    for (const axis of axes)
                        if (!disposed && owns(axis))
                            style[`keyframe:${axis}`] = held[axis];
                }
                finally {
                    writing = false;
                }
            }
        },
        /** Flush the restored/current declarations before any draw can see probe measurements. */
        layout() {
            const { node, bounds } = measure();
            node.layout(bounds.left, bounds.top, bounds.right, bounds.bottom);
        },
        commit(values) {
            writing = true;
            try {
                if (values)
                    for (const axis of axes)
                        if (owns(axis) && values[axis] !== undefined)
                            view[axis] = bounded(view, axis, values[axis]);
            }
            finally {
                writing = false;
                clear();
            }
        },
        watch(takeover) {
            claim();
            const undo = [];
            releaseHooks = () => undo
                .splice(0)
                .reverse()
                .forEach((off) => off());
            // A local/CSS write hidden under the animation override still takes ownership.
            for (const axis of axes)
                for (const name of [axis, `css:${axis}`, `keyframe:${axis}`]) {
                    const own = Object.getOwnPropertyDescriptor(style, name);
                    let source = style;
                    let descriptor;
                    while (source && !descriptor) {
                        descriptor = Object.getOwnPropertyDescriptor(source, name);
                        source = Object.getPrototypeOf(source);
                    }
                    if (!descriptor?.set || !descriptor.get || own?.configurable === false)
                        throw new Error(process.env.NODE_ENV !== 'production' ? `animateSize cannot observe ownership of ${name}.` : joltErrorCode("JCSNIKM"));
                    const original = descriptor;
                    const set = function (value) {
                        if (!writing)
                            takeover();
                        original.set.call(this, value);
                    };
                    Object.defineProperty(style, name, {
                        configurable: true,
                        get: original.get,
                        set,
                    });
                    undo.push(() => {
                        if (Object.getOwnPropertyDescriptor(style, name)?.set !== set)
                            return;
                        if (own)
                            Object.defineProperty(style, name, own);
                        else
                            delete style[name];
                    });
                }
        },
        dispose() {
            disposed = true;
            releaseHooks();
            clear();
            const current = overlays.get(view);
            for (const axis of axes)
                if (owns(axis))
                    current.delete(axis);
            if (!current?.size)
                overlays.delete(view);
        },
    };
}
function bounded(view, axis, value) {
    if (value === 'auto')
        return value;
    const minimum = axis === 'width' ? view.minWidth : view.minHeight;
    const maximum = axis === 'width' ? view.maxWidth : view.maxHeight;
    const dip = layout.toDeviceIndependentPixels;
    const min = typeof minimum === 'number'
        ? minimum
        : dip((axis === 'width' ? view.effectiveMinWidth : view.effectiveMinHeight) ?? 0);
    const max = typeof maximum === 'number'
        ? maximum
        : dip((axis === 'width' ? view.effectiveMaxWidth : view.effectiveMaxHeight) ??
            Infinity);
    return Math.min(max, Math.max(0, min, value));
}
export function dimension(value, label) {
    if (value !== 'auto' &&
        (typeof value !== 'number' || !Number.isFinite(value) || value < 0))
        throw new RangeError(process.env.NODE_ENV !== 'production' ? `animateSize ${label} must be a nonnegative finite DIP number or "auto"; percentages and unit objects are unsupported.` : joltErrorCode("JT9STQ3"));
}
import { errorCode as joltErrorCode } from './core/error-code.js'
//# sourceMappingURL=size-layout.js.map