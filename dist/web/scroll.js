import { DerivedValueNode, NumericValue } from './value.js';
import { numericMap } from '../core/numeric-map.js';
export function scrollAxis(options = {}) {
    if (!options ||
        typeof options !== 'object' ||
        Array.isArray(options) ||
        Object.keys(options).some((key) => key !== 'axis'))
        throw new TypeError(process.env.NODE_ENV !== 'production' ? 'Scroll value options support axis.' : joltErrorCode("JI2HVV5"));
    const axis = options.axis ?? 'y';
    if (axis !== 'x' && axis !== 'y')
        throw new TypeError(process.env.NODE_ENV !== 'production' ? 'Scroll axis must be x or y.' : joltErrorCode("JVXYU1F"));
    return axis;
}
function flow(view, element, axis) {
    const css = view.getComputedStyle(element);
    if (css.writingMode !== 'horizontal-tb' ||
        css.flexDirection === (axis === 'x' ? 'row-reverse' : 'column-reverse'))
        throw new TypeError(process.env.NODE_ENV !== 'production' ? 'Scroll motion supports ordinary horizontal/vertical flow, not reversed flex or vertical writing modes.' : joltErrorCode("JKZMO04"));
    return axis === 'x' && css.direction === 'rtl';
}
/** Normalized CSS pixels. A fixed source/axis; replacement uses a new handle. */
export class ScrollValueNode extends NumericValue {
    document;
    source;
    axis;
    element;
    view;
    resize;
    mutations;
    flowChanges;
    rtl = false;
    observed = new Set();
    listening = false;
    maximum = 0;
    geometryDirty = true;
    next = 0;
    lastChange = 0;
    task = {
        read: () => {
            this.next = this.readOffset();
        },
        update: (at) => {
            this.updateOffset(this.next, at);
        },
    };
    enqueue = () => {
        if (!this.ended)
            this.scheduler.add(this.task);
    };
    invalidate = () => {
        this.geometryDirty = true;
        this.enqueue();
    };
    constructor(document, source, axis, scheduler, report, forget) {
        const view = document.defaultView;
        const element = source === document ? document.scrollingElement : source;
        if (!(element instanceof view.HTMLElement) ||
            !element.isConnected ||
            element.ownerDocument !== document)
            throw new TypeError(process.env.NODE_ENV !== 'production' ? 'Scroll sources must be the runtime document or a mounted HTMLElement in it.' : joltErrorCode("JC1SW7X"));
        flow(view, element, axis);
        super(scheduler, 0, report, forget);
        this.document = document;
        this.source = source;
        this.axis = axis;
        this.view = view;
        this.element = element;
        this.position = this.next = this.readOffset();
        this.resize = new view.ResizeObserver(this.invalidate);
        this.mutations = new view.MutationObserver(() => {
            this.observeContent();
            this.invalidate();
        });
        this.mutations.observe(element, {
            childList: true,
            subtree: true,
            characterData: true,
        });
        this.flowChanges = new view.MutationObserver(this.invalidate);
        for (let ancestor = element; ancestor; ancestor = ancestor.parentElement)
            this.flowChanges.observe(ancestor, {
                attributes: true,
                attributeFilter: ['dir', 'class', 'style'],
            });
        this.observeContent();
        view.addEventListener('resize', this.invalidate);
        document.fonts?.addEventListener('loadingdone', this.invalidate);
    }
    observeContent() {
        const wanted = new Set([this.element, ...this.element.children]);
        for (const node of this.observed)
            if (!wanted.has(node)) {
                this.resize.unobserve(node);
                this.observed.delete(node);
            }
        for (const node of wanted)
            if (!this.observed.has(node)) {
                this.resize.observe(node);
                this.observed.add(node);
            }
    }
    readOffset() {
        if (!this.element.isConnected || this.element.ownerDocument !== this.document) {
            this.dispose();
            return this.position;
        }
        if (this.geometryDirty) {
            this.rtl = flow(this.view, this.element, this.axis);
            this.maximum = Math.max(0, this.axis === 'x'
                ? this.element.scrollWidth - this.element.clientWidth
                : this.element.scrollHeight - this.element.clientHeight);
            this.geometryDirty = false;
        }
        const offset = this.axis === 'x'
            ? this.element.scrollLeft * (this.rtl ? -1 : 1)
            : this.element.scrollTop;
        return Math.min(this.maximum, Math.max(0, offset));
    }
    updateOffset(value, at) {
        if (this.ended)
            return;
        const elapsed = at - this.time;
        const speed = value === this.position || elapsed <= 0
            ? 0
            : ((value - this.position) * 1000) / elapsed;
        this.time = at;
        if (value !== this.position)
            this.lastChange = at;
        this.publish(value, speed);
    }
    get() {
        return this.ended ? this.position : this.readOffset();
    }
    getVelocity() {
        // Scroll velocity is sampled input, not an analytic browser trajectory.
        return this.ended || this.scheduler.now() - this.lastChange > 100 ? 0 : this.speed;
    }
    demandChanged() {
        const needed = this.demanded && !this.ended;
        if (needed === this.listening)
            return;
        this.listening = needed;
        if (needed)
            this.source.addEventListener('scroll', this.enqueue, { passive: true });
        else
            this.source.removeEventListener('scroll', this.enqueue);
    }
    refresh() {
        if (this.ended)
            return;
        this.geometryDirty = true;
        this.observeContent();
        this.updateOffset(this.readOffset(), this.scheduler.now());
    }
    dispose() {
        if (this.ended)
            return;
        this.source.removeEventListener('scroll', this.enqueue);
        this.resize?.disconnect();
        this.mutations?.disconnect();
        this.flowChanges?.disconnect();
        this.observed.clear();
        this.view?.removeEventListener('resize', this.invalidate);
        this.document.fonts?.removeEventListener('loadingdone', this.invalidate);
        this.scheduler.remove(this.task);
        super.dispose();
    }
}
export function scrollPlan(frames, options, measured) {
    if (!options ||
        typeof options !== 'object' ||
        Object.keys(options).some((k) => !['range', 'execution', 'times', 'axis'].includes(k)))
        throw new TypeError(process.env.NODE_ENV !== 'production' ? 'Scroll options support range, execution, times and axis.' : joltErrorCode("JYUBSDS"));
    const axis = scrollAxis({ axis: options.axis });
    const range = measured ?? options.range;
    if (!Array.isArray(range) ||
        range.length !== 2 ||
        range.some((n) => !Number.isFinite(n)) ||
        (!measured && range[0] < 0) ||
        range[1] <= range[0] ||
        range[1] > 1e9)
        throw new RangeError(process.env.NODE_ENV !== 'production' ? 'Scroll range must increase between 0 and 1e9 CSS pixels.' : joltErrorCode("JX8S548"));
    if (options.execution !== undefined &&
        !['auto', 'scheduler'].includes(options.execution))
        throw new TypeError(process.env.NODE_ENV !== 'production' ? 'Scroll execution must be auto or scheduler.' : joltErrorCode("J4R0GHD"));
    if (!frames || typeof frames !== 'object' || !Object.keys(frames).length)
        throw new TypeError(process.env.NODE_ENV !== 'production' ? 'Scroll playback requires explicit numeric keyframes.' : joltErrorCode("JQESFFV"));
    const plans = new Map();
    for (const [name, output] of Object.entries(frames)) {
        if (![
            'x',
            'y',
            'rotate',
            'rotateX',
            'rotateY',
            'scale',
            'scaleX',
            'scaleY',
            'opacity',
        ].includes(name))
            throw new TypeError(process.env.NODE_ENV !== 'production' ? 'Scroll playback supports 2D transforms and opacity.' : joltErrorCode("JJ5REWA"));
        if (!Array.isArray(output))
            throw new TypeError(process.env.NODE_ENV !== 'production' ? 'Scroll frames must be explicit numeric arrays.' : joltErrorCode("JUXE2WB"));
        const offsets = options.times ?? output.map((_, i) => i / (output.length - 1));
        if (offsets[0] !== 0 || offsets.at(-1) !== 1)
            throw new RangeError(process.env.NODE_ENV !== 'production' ? 'Scroll times must start at 0 and end at 1.' : joltErrorCode("J7JW7TS"));
        numericMap(offsets, output);
        const input = offsets.map((t) => range[0] + (range[1] - range[0]) * t);
        numericMap(input, output);
        for (const property of name === 'scale'
            ? ['scaleX', 'scaleY']
            : [name]) {
            if (name === 'scale' && frames[property])
                continue;
            plans.set(property, {
                input,
                output: [...output],
                points: offsets.map((p, i) => ({ time: p * 1000, value: output[i] })),
            });
        }
    }
    return {
        plans,
        range: [range[0], range[1]],
        native: options.execution !== 'scheduler',
        axis,
    };
}
export class ScrollLinkedNode extends DerivedValueNode {
    scroll;
    property;
    range;
    points;
    native;
    reduced;
    constructor(scroll, property, range, points, native, input, output, reduced, report, forget) {
        super(scroll, numericMap(input, output), report, forget);
        this.scroll = scroll;
        this.property = property;
        this.range = range;
        this.points = points;
        this.native = native;
        this.reduced = reduced;
    }
    get spatiallyReduced() {
        return this.property !== 'opacity' && this.reduced();
    }
    setRange(range) {
        this.range = range;
        this.remap(numericMap(this.points.map((point) => range[0] + ((range[1] - range[0]) * point.time) / 1000), this.points.map((point) => point.value)));
    }
    get() {
        return !this.disposed && this.spatiallyReduced
            ? this.points.at(-1).value
            : super.get();
    }
    getVelocity() {
        return this.spatiallyReduced ? 0 : super.getVelocity();
    }
}
export function nativeScrollBinding(source, property) {
    if (source instanceof ScrollLinkedNode)
        return source;
    if (!(source instanceof DerivedValueNode) ||
        !['x', 'y', 'scaleX', 'scaleY', 'rotate', 'rotateX', 'rotateY', 'opacity'].includes(property))
        return undefined;
    const { source: scroll, map } = source.mapping;
    if (!(scroll instanceof ScrollValueNode) || !map.clamp)
        return undefined;
    const start = map.input[0], end = map.input.at(-1);
    if (start < 0)
        return undefined;
    return {
        scroll,
        range: [start, end],
        native: true,
        spatiallyReduced: false,
        property: property,
        points: map.input.map((value, i) => ({
            time: ((value - start) / (end - start)) * 1000,
            value: map.output[i],
        })),
        get: () => source.get(),
    };
}
import { errorCode as joltErrorCode } from '../core/error-code.js'
//# sourceMappingURL=scroll.js.map