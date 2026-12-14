import { drawingPatch, drawingSnapshot, drawingUpdate, prepareDrawing, } from '../core/drawing.js';
import { pathString } from '../core/shape-path.js';
import { decorativeLayer, effectTarget, positioned } from './effect.js';
import { colorCSS } from './properties.js';
import { parseColor } from './style.js';
const owners = new WeakSet();
/** Ordered SVG paths preserve per-item fill/stroke and alpha compositing. */
export function createDrawing(target, options, host) {
    effectTarget(target, host);
    if (options?.unload !== undefined &&
        options.unload !== 'stop' &&
        options.unload !== 'pause')
        throw new TypeError(process.env.NODE_ENV !== 'production' ? 'Drawing unload must be stop or pause.' : joltErrorCode("J9T991P"));
    const retainOnUnload = options?.unload === 'pause';
    if (owners.has(target))
        throw new Error(process.env.NODE_ENV !== 'production' ? 'This target already owns a drawing surface.' : joltErrorCode("J65FY19"));
    const color = (value) => parseColor(host.document, value);
    let state = prepareDrawing(options, color), painted;
    let layer = decorativeLayer(target, 'drawing');
    let svg = host.document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.setAttribute('viewBox', state.viewBox.join(' '));
    svg.setAttribute('width', '100%');
    svg.setAttribute('height', '100%');
    svg.style.cssText = 'display:block;overflow:hidden';
    layer.append(svg);
    let nodes = new Map();
    let ended = false, held = false;
    const off = [];
    const intact = () => !ended &&
        target.ownerDocument === host.document &&
        layer.parentNode === target &&
        svg.parentNode === layer;
    const valid = () => intact() && target.isConnected;
    const retainDetached = () => retainOnUnload && intact() && !target.isConnected;
    const blocked = () => held || (!ended && (!target.isConnected || host.document.hidden));
    const paint = (next) => {
        if (blocked()) {
            state = next;
            return;
        }
        const prior = new Map(painted?.items.map((item) => [item.id, item]));
        const oldStyles = new Map(painted?.styles.map((style) => [style.id, JSON.stringify(style)]));
        const styles = new Map(next.styles.map((style) => [style.id, style]));
        const prepared = new Map();
        // All geometry and styles were validated before preparing replacement nodes.
        for (const item of next.items) {
            const style = styles.get(item.style);
            let node = nodes.get(item.id);
            if (!node ||
                prior.get(item.id) !== item ||
                oldStyles.get(item.style) !== JSON.stringify(style)) {
                node = host.document.createElementNS(svg.namespaceURI, 'path');
                node.dataset.joltItem = item.id;
                node.setAttribute('d', pathString(item.path));
                node.setAttribute('fill', colorCSS(style.fill));
                node.setAttribute('stroke', colorCSS(style.stroke));
                node.setAttribute('stroke-width', String(style.width));
                node.setAttribute('stroke-linecap', style.cap);
                node.setAttribute('stroke-linejoin', style.join);
                node.setAttribute('fill-rule', style.rule);
            }
            prepared.set(item.id, node);
        }
        for (const [id, node] of nodes)
            if (prepared.get(id) !== node)
                node.remove();
        let cursor = svg.firstElementChild;
        for (const node of prepared.values()) {
            if (node !== cursor)
                svg.insertBefore(node, cursor);
            cursor = node.nextElementSibling;
        }
        nodes = prepared;
        state = painted = next;
    };
    const dispose = () => {
        if (ended)
            return;
        ended = true;
        layer.remove();
        nodes.clear();
        painted = undefined;
        state = {
            ...state,
            items: [],
            styles: [],
            sourceStyles: {},
            commands: 0,
            components: 0,
        };
        owners.delete(target);
        for (const release of off.splice(0).reverse())
            release();
        svg.replaceChildren();
        layer.replaceChildren();
        target = undefined;
        layer = undefined;
        svg = undefined;
        host = undefined;
    };
    const alive = () => {
        if (!valid() && !retainDetached()) {
            dispose();
            throw new Error(process.env.NODE_ENV !== 'production' ? 'Drawing is disposed or detached.' : joltErrorCode("J9CSVIB"));
        }
    };
    const refresh = () => {
        if (!valid()) {
            if (!retainDetached())
                dispose();
        }
        else if (!blocked() && painted !== state)
            paint(state);
    };
    const drawing = {
        get disposed() {
            return ended;
        },
        get suspended() {
            return blocked();
        },
        set(values) {
            alive();
            paint(drawingUpdate(state, values, color));
        },
        update(items) {
            alive();
            paint(drawingPatch(state, items, color));
        },
        snapshot: () => drawingSnapshot(state, !ended && valid()),
        suspend() {
            if (!ended)
                held = true;
        },
        resume() {
            if (!ended) {
                alive();
                held = false;
                paint(state);
            }
        },
        dispose,
    };
    owners.add(target);
    try {
        off.push(positioned(target));
        target.append(layer);
        paint(state);
        off.push(host.visibility(refresh));
        off.push(host.register(target, {
            get disposed() {
                return ended;
            },
            get paused() {
                return held;
            },
            pause: drawing.suspend,
            play: drawing.resume,
            cancel() { },
            dispose,
            retainDetached,
        }, refresh));
    }
    catch (error) {
        dispose();
        throw error;
    }
    return drawing;
}
import { errorCode as joltErrorCode } from '../core/error-code.js'
//# sourceMappingURL=drawing.js.map