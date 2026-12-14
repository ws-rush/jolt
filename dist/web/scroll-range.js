const edges = { start: 0, center: 0.5, end: 1 };
export function alignment(value) {
    if (typeof value !== 'string')
        throw new TypeError(process.env.NODE_ENV !== 'production' ? 'Scroll alignments must be strings.' : joltErrorCode("J0M5WG0"));
    const parts = value.split(' ');
    if (parts.length !== 2 || parts.some((part) => !Object.hasOwn(edges, part)))
        throw new TypeError(process.env.NODE_ENV !== 'production' ? 'Scroll alignment needs two edges: start, center or end.' : joltErrorCode("JW04HA1"));
    return parts.map((part) => edges[part]);
}
/** Event-driven layout tracking. It never polls a settled page or replaces a binding. */
export class ElementScrollRange {
    document;
    source;
    axis;
    scheduler;
    view;
    viewport;
    start;
    end;
    element;
    ended = false;
    resize;
    mutations;
    observed = new Set();
    queued;
    task;
    invalidate;
    constructor(document, source, axis, options, scheduler) {
        this.document = document;
        this.source = source;
        this.axis = axis;
        this.scheduler = scheduler;
        this.view = document.defaultView;
        if (!options ||
            typeof options !== 'object' ||
            Object.keys(options).some((key) => !['element', 'start', 'end'].includes(key)) ||
            !(options.element instanceof this.view.HTMLElement))
            throw new TypeError(process.env.NODE_ENV !== 'production' ? 'An element scroll range needs element and optional start/end alignments.' : joltErrorCode("JW5MIX0"));
        this.element = options.element;
        this.viewport = (source === document ? document.scrollingElement : source);
        this.start = alignment(options.start ?? 'start end');
        this.end = alignment(options.end ?? 'end start');
        this.task = {};
        this.invalidate = () => {
            if (!this.ended)
                scheduler.add(this.task);
        };
    }
    measure() {
        const element = this.element, viewport = this.viewport;
        if (!(viewport instanceof this.view.HTMLElement) ||
            !viewport.isConnected ||
            viewport.ownerDocument !== this.document ||
            !element.isConnected ||
            element.ownerDocument !== this.document ||
            element === viewport ||
            !viewport.contains(element))
            throw new TypeError(process.env.NODE_ENV !== 'production' ? 'The scroll range element must remain mounted inside its scroll source.' : joltErrorCode("JRBFBXP"));
        // A transformed/sticky anchor would feed its moving pose back into its own range.
        for (let node = element; node; node = node.parentElement) {
            const css = this.view.getComputedStyle(node);
            if (css.position === 'fixed' ||
                css.position === 'sticky' ||
                css.perspective !== 'none' ||
                (parseFloat(css.zoom) || 1) !== 1 ||
                !new this.view.DOMMatrix(css.transform === 'none' ? undefined : css.transform)
                    .isIdentity ||
                [css.translate, css.rotate, css.scale].some((value) => value !== 'none'))
                throw new TypeError(process.env.NODE_ENV !== 'production' ? 'Element scroll ranges need an untransformed, non-sticky layout anchor and ancestors. Animate a child instead.' : joltErrorCode("J8HWAB0"));
            if (node !== element &&
                node !== viewport &&
                viewport.contains(node) &&
                (this.axis === 'y'
                    ? node.scrollHeight > node.clientHeight
                    : node.scrollWidth > node.clientWidth) &&
                /auto|scroll|hidden/.test(this.axis === 'y' ? css.overflowY : css.overflowX))
                throw new TypeError(process.env.NODE_ENV !== 'production' ? 'An element scroll range cannot cross another scroll container.' : joltErrorCode("J56C30U"));
        }
        const rect = element.getBoundingClientRect(), box = viewport.getBoundingClientRect();
        const horizontal = this.axis === 'x';
        const rtl = horizontal && this.view.getComputedStyle(viewport).direction === 'rtl';
        const documentSource = this.source === this.document;
        const extent = horizontal ? rect.width : rect.height;
        const size = horizontal ? viewport.clientWidth : viewport.clientHeight;
        const left = documentSource ? 0 : box.left + viewport.clientLeft;
        const top = documentSource ? 0 : box.top + viewport.clientTop;
        const offset = horizontal ? viewport.scrollLeft * (rtl ? -1 : 1) : viewport.scrollTop;
        const position = offset +
            (horizontal ? (rtl ? left + size - rect.right : rect.left - left) : rect.top - top);
        const resolve = ([local, visible]) => position + extent * local - size * visible;
        const range = [resolve(this.start), resolve(this.end)];
        if (range.some((n) => !Number.isFinite(n) || Math.abs(n) > 1e9) ||
            range[1] <= range[0])
            throw new RangeError(process.env.NODE_ENV !== 'production' ? 'Element scroll alignments must produce an increasing finite range.' : joltErrorCode("J75YRCP"));
        return range;
    }
    observe(changed, failed) {
        const refresh = () => {
            if (this.ended)
                return;
            try {
                this.watchBoxes();
                this.queued = this.measure();
            }
            catch (error) {
                this.dispose();
                failed(error);
            }
        };
        this.task.read = refresh;
        this.task.write = () => {
            if (this.ended || !this.queued)
                return;
            const range = this.queued;
            this.queued = undefined;
            try {
                changed(range);
            }
            catch (error) {
                this.dispose();
                failed(error);
            }
        };
        this.resize = new this.view.ResizeObserver(this.invalidate);
        // Ignore paint-only inline writes, including Jolt's scheduler fallback.
        const style = this.document.createElement('span').style;
        const signature = (text, anchorPath) => {
            style.cssText = text;
            return Array.from(style)
                .filter((name) => name.startsWith('--') ||
                /^(width|height|min-|max-|display|position|inset|top|right|bottom|left|margin|padding|border.*width|box-sizing|font|line-height|letter-spacing|white-space|word-|text-|flex|grid|gap|align|justify|order|overflow|writing-mode|direction|zoom)/.test(name) ||
                (anchorPath && /^(transform|translate|rotate|scale|perspective)/.test(name)))
                .sort()
                .map((name) => `${name}:${style.getPropertyValue(name)}!${style.getPropertyPriority(name)}`)
                .join(';');
        };
        this.mutations = new this.view.MutationObserver((records) => {
            if (records.some((record) => {
                if (record.type !== 'attributes' || record.attributeName !== 'style')
                    return true;
                const node = record.target;
                const anchorPath = node === this.element || node.contains(this.element);
                return (signature(record.oldValue ?? '', anchorPath) !==
                    signature(node.getAttribute('style') ?? '', anchorPath));
            }))
                this.invalidate();
        });
        this.mutations.observe(this.viewport, {
            subtree: true,
            childList: true,
            characterData: true,
            attributes: true,
            attributeOldValue: true,
        });
        for (let ancestor = this.viewport.parentElement; ancestor; ancestor = ancestor.parentElement)
            this.mutations.observe(ancestor, { attributes: true, attributeOldValue: true });
        this.watchBoxes();
        this.view.addEventListener('resize', this.invalidate);
        this.document.fonts?.addEventListener('loadingdone', this.invalidate);
    }
    watchBoxes() {
        const wanted = new Set([this.element, this.viewport]);
        for (let node = this.element.parentElement; node; node = node.parentElement) {
            wanted.add(node);
            for (const sibling of node.children)
                wanted.add(sibling);
            if (node === this.viewport)
                break;
        }
        for (const node of this.observed)
            if (!wanted.has(node))
                this.resize?.unobserve(node);
        for (const node of wanted)
            if (!this.observed.has(node))
                this.resize?.observe(node);
        this.observed = wanted;
    }
    dispose() {
        if (this.ended)
            return;
        this.ended = true;
        this.resize?.disconnect();
        this.mutations?.disconnect();
        this.observed.clear();
        this.scheduler.remove(this.task);
        this.view.removeEventListener('resize', this.invalidate);
        this.document.fonts?.removeEventListener('loadingdone', this.invalidate);
    }
}
import { errorCode as joltErrorCode } from '../core/error-code.js'
//# sourceMappingURL=scroll-range.js.map