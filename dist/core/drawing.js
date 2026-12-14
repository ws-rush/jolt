import { shapePath } from './shape-path.js';
export const drawingLimits = Object.freeze({
    items: 1024,
    styles: 64,
    commands: 8192,
    components: 65536,
    payloadBytes: 2097152,
});
function bounded(value, name, min = -1000000, max = 1000000) {
    if (!Number.isFinite(value) || value < min || value > max)
        throw new RangeError(process.env.NODE_ENV !== 'production' ? `${name} must be within ${min}..${max}.` : joltErrorCode("JYWEU4K"));
    return value;
}
const key = (value) => {
    if (typeof value !== 'string' || !/^[\w.-]{1,128}$/.test(value))
        throw new TypeError(process.env.NODE_ENV !== 'production' ? 'Drawing ids are 1..128 letters, digits, dots, underscores or hyphens.' : joltErrorCode("JRGX9XR"));
    return value;
};
function geometry(item) {
    if (item.kind === 'path')
        return shapePath(item.d);
    if (item.kind === 'circle') {
        const x = bounded(item.cx, 'cx'), y = bounded(item.cy, 'cy'), r = bounded(item.radius, 'radius', 0.001);
        return shapePath(`M${x - r} ${y}a${r} ${r} 0 1 0 ${r * 2} 0a${r} ${r} 0 1 0 ${-r * 2} 0Z`);
    }
    if (item.kind === 'rect') {
        const x = bounded(item.x, 'x'), y = bounded(item.y, 'y'), w = bounded(item.width, 'width', 0.001), h = bounded(item.height, 'height', 0.001);
        return shapePath(`M${x} ${y}h${w}v${h}h${-w}Z`);
    }
    throw new TypeError(process.env.NODE_ENV !== 'production' ? 'Drawing items support circle, rect and path.' : joltErrorCode("J54NTK2"));
}
export function prepareDrawing(input, color, previous) {
    if (!input ||
        !Array.isArray(input.viewBox) ||
        input.viewBox.length !== 4 ||
        !Array.isArray(input.items) ||
        !input.styles ||
        typeof input.styles !== 'object' ||
        Array.isArray(input.styles))
        throw new TypeError(process.env.NODE_ENV !== 'production' ? 'Drawing needs viewBox, items and named styles.' : joltErrorCode("JWTBU96"));
    if (input.items.length > drawingLimits.items ||
        Object.keys(input.styles).length > drawingLimits.styles)
        throw new RangeError(process.env.NODE_ENV !== 'production' ? 'Drawing exceeds its item/style budget.' : joltErrorCode("JE2ZATI"));
    const viewBox = input.viewBox.map((n, i) => bounded(n, 'viewBox', i < 2 ? -1000000 : 0.001));
    const sourceStyles = Object.create(null);
    const styles = Object.entries(input.styles).map(([id, style]) => {
        key(id);
        if (!style ||
            typeof style !== 'object' ||
            Object.keys(style).some((key) => !['fill', 'stroke', 'strokeWidth', 'lineCap', 'lineJoin', 'fillRule'].includes(key)))
            throw new TypeError(process.env.NODE_ENV !== 'production' ? 'Expected drawing style with supported fill/stroke fields.' : joltErrorCode("J02GVYR"));
        const cap = style.lineCap ?? 'round', join = style.lineJoin ?? 'round', rule = style.fillRule ?? 'nonzero';
        if (!['butt', 'round', 'square'].includes(cap) ||
            !['miter', 'round', 'bevel'].includes(join) ||
            !['nonzero', 'evenodd'].includes(rule))
            throw new TypeError(process.env.NODE_ENV !== 'production' ? 'Invalid drawing stroke/fill style.' : joltErrorCode("JLP51QF"));
        sourceStyles[id] = { ...style };
        return {
            id,
            fill: color(style.fill ?? '#00000000'),
            stroke: color(style.stroke ?? '#202630'),
            width: bounded(style.strokeWidth ?? 2, 'strokeWidth', 0, 1000),
            cap,
            join,
            rule,
        };
    });
    const old = new Map(previous?.items.map((item) => [item.id, item]));
    const ids = new Set();
    let commands = 0, components = 0, sourceBytes = JSON.stringify(sourceStyles).length;
    const items = input.items.map((item) => {
        if (!item || typeof item !== 'object')
            throw new TypeError(process.env.NODE_ENV !== 'production' ? 'Expected drawing item.' : joltErrorCode("JQ9H3C8"));
        const fields = item.kind === 'circle'
            ? ['cx', 'cy', 'radius']
            : item.kind === 'rect'
                ? ['x', 'y', 'width', 'height']
                : ['d'];
        if (Object.keys(item).some((key) => !['id', 'style', 'kind', ...fields].includes(key)))
            throw new TypeError(process.env.NODE_ENV !== 'production' ? 'Unknown drawing item field.' : joltErrorCode("JA72TNC"));
        key(item.id);
        key(item.style);
        if (ids.has(item.id) || !Object.hasOwn(sourceStyles, item.style))
            throw new Error(process.env.NODE_ENV !== 'production' ? 'Drawing item ids must be unique and reference a declared style.' : joltErrorCode("JO758EJ"));
        ids.add(item.id);
        const signature = JSON.stringify(item), prior = old.get(item.id);
        sourceBytes += signature.length;
        if (sourceBytes > drawingLimits.payloadBytes)
            throw new RangeError(process.env.NODE_ENV !== 'production' ? 'Drawing source exceeds its retained payload budget.' : joltErrorCode("JM4MSN4"));
        const prepared = prior?.signature === signature
            ? prior
            : {
                id: item.id,
                style: item.style,
                source: { ...item },
                signature,
                path: geometry(item),
            };
        commands += prepared.path.commands.length;
        components += prepared.path.points.length;
        if (commands > drawingLimits.commands || components > drawingLimits.components)
            throw new RangeError(process.env.NODE_ENV !== 'production' ? 'Drawing exceeds its total geometry budget.' : joltErrorCode("J6LMBAL"));
        return prepared;
    });
    return { viewBox, styles, sourceStyles, items, commands, components };
}
export function drawingUpdate(state, values, color) {
    if (!values ||
        typeof values !== 'object' ||
        Object.keys(values).some((key) => key !== 'items' && key !== 'styles'))
        throw new TypeError(process.env.NODE_ENV !== 'production' ? 'Drawing set accepts items and styles.' : joltErrorCode("JGAWBLP"));
    return prepareDrawing({
        viewBox: state.viewBox,
        items: values.items ?? state.items.map((item) => item.source),
        styles: values.styles ?? state.sourceStyles,
    }, color, state);
}
export function drawingPatch(state, items, color) {
    if (!Array.isArray(items))
        throw new TypeError(process.env.NODE_ENV !== 'production' ? 'Drawing update needs existing items.' : joltErrorCode("JWIBLBQ"));
    const patches = new Map(items.map((item) => [item.id, item]));
    const ids = new Set(state.items.map((item) => item.id));
    if (patches.size !== items.length || [...patches.keys()].some((id) => !ids.has(id)))
        throw new Error(process.env.NODE_ENV !== 'production' ? 'Drawing update requires unique existing ids; use set for insertion/removal.' : joltErrorCode("J2O876B"));
    return drawingUpdate(state, { items: state.items.map((item) => patches.get(item.id) ?? item.source) }, color);
}
export function drawingProgram(state, previous, points) {
    const old = new Map(previous?.items.map((item) => [item.id, item]));
    const items = state.items
        .filter((item) => old.get(item.id) !== item)
        .map((item) => {
        if (!points)
            return {
                id: item.id,
                style: item.style,
                commands: item.path.commands,
                points: item.path.points,
            };
        const offset = points.length;
        points.push(...item.path.points);
        const source = item.source;
        const primitive = source.kind === 'circle'
            ? [source.cx, source.cy, source.radius]
            : source.kind === 'rect'
                ? [source.x, source.y, source.width, source.height]
                : undefined;
        return {
            id: item.id,
            style: item.style,
            commands: item.path.commands,
            offset,
            count: item.path.points.length,
            primitive,
        };
    });
    const sameOrder = !!previous &&
        previous.items.length === state.items.length &&
        previous.items.every((item, i) => item.id === state.items[i].id);
    const sameStyles = !!previous && JSON.stringify(previous.styles) === JSON.stringify(state.styles);
    const payload = JSON.stringify({
        viewBox: state.viewBox,
        styles: points && sameStyles ? undefined : state.styles,
        order: points && sameOrder ? undefined : state.items.map((item) => item.id),
        items,
    });
    if (payload.length + (points?.length ?? 0) * 4 > drawingLimits.payloadBytes)
        throw new RangeError(process.env.NODE_ENV !== 'production' ? 'Drawing update exceeds its serialized payload budget.' : joltErrorCode("JAH7O3E"));
    return payload;
}
export function drawingSnapshot(state, attached) {
    return {
        items: state.items.length,
        styles: state.styles.length,
        commands: state.commands,
        components: state.components,
        geometryBytes: state.components * 8,
        attached,
    };
}
import { errorCode as joltErrorCode } from './error-code.js'
//# sourceMappingURL=drawing.js.map