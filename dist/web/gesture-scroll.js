import { consumeScroll } from '../core/gesture-math.js';
import { solveDecay, DEFAULT_FRICTION } from '../core/decay.js';
export function createGestureScroll(surface, options, host) {
    const element = options.element, axis = options.axis ?? 'y';
    const view = surface.ownerDocument.defaultView;
    const friction = options.friction ?? DEFAULT_FRICTION;
    if (!(element instanceof view.HTMLElement) ||
        !surface.contains(element) ||
        !['x', 'y'].includes(axis))
        throw new TypeError(process.env.NODE_ENV !== 'production' ? 'Gesture scroll requires a descendant container and a valid axis.' : joltErrorCode("JFX50AP"));
    if (!Number.isFinite(friction) || friction <= 0 || friction >= 1)
        throw new RangeError(process.env.NODE_ENV !== 'production' ? 'Scroll friction must be between zero and one.' : joltErrorCode("JSJ8U7N"));
    let chain = [element], animation;
    // Some engines expose integer scroll offsets. Preserve subpixel input instead
    // of rounding every pointer delta, and discard it when an external scroll wins.
    let fractions = new WeakMap();
    const metric = (node) => {
        const max = Math.max(0, axis === 'y'
            ? node.scrollHeight - node.clientHeight
            : node.scrollWidth - node.clientWidth);
        const rtl = axis === 'x' && view.getComputedStyle(node).direction === 'rtl';
        const actual = axis === 'y' ? node.scrollTop : rtl ? max + node.scrollLeft : node.scrollLeft;
        const previous = fractions.get(node);
        return {
            position: previous && previous.actual === actual && previous.max === max
                ? previous.requested
                : actual,
            max,
            rtl,
        };
    };
    const stop = () => {
        if (animation)
            host.scheduler.remove(animation);
        animation = undefined;
    };
    const consume = (delta, panel, bounds) => {
        chain = chain.filter((node) => node.isConnected && surface.contains(node));
        const metrics = chain.map(metric), next = consumeScroll(delta, panel, bounds, metrics);
        chain.forEach((node, i) => {
            if (axis === 'y')
                node.scrollTop = next.scroll[i];
            else
                node.scrollLeft = next.scroll[i] - (metrics[i].rtl ? metrics[i].max : 0);
            fractions.set(node, {
                requested: next.scroll[i],
                actual: axis === 'y'
                    ? node.scrollTop
                    : node.scrollLeft + (metrics[i].rtl ? metrics[i].max : 0),
                max: metrics[i].max,
            });
        });
        return next;
    };
    return {
        axis,
        stop,
        begin(event) {
            stop();
            fractions = new WeakMap();
            chain = [];
            for (const node of event.composedPath()) {
                if (node instanceof view.HTMLElement && element.contains(node)) {
                    const css = view.getComputedStyle(node), overflow = axis === 'y' ? css.overflowY : css.overflowX;
                    if (node === element || /auto|scroll/.test(overflow))
                        chain.push(node);
                }
                if (node === element)
                    break;
            }
            if (!chain.includes(element))
                chain = [element];
        },
        consume,
        release(velocity, panel, bounds, write) {
            stop();
            if (host.reduced() || Math.abs(velocity) < 1)
                return;
            const curve = solveDecay(0, velocity, friction, 0.25), start = host.scheduler.now();
            let last = 0;
            animation = {
                update(time) {
                    const elapsed = time - start, value = curve.position(elapsed), delta = value - last;
                    last = value;
                    const next = consume(delta, panel(), bounds());
                    write(next.panel);
                    if (elapsed < curve.duration && Math.abs(next.remaining) < Math.abs(delta))
                        return true;
                    animation = undefined;
                },
            };
            host.scheduler.add(animation);
        },
        get active() {
            return animation !== undefined;
        },
    };
}
import { errorCode as joltErrorCode } from '../core/error-code.js'
//# sourceMappingURL=gesture-scroll.js.map