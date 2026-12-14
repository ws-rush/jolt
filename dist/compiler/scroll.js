import { compose } from '../web/compose.js';
import { scrollPlan } from '../web/scroll.js';
import { alignment } from '../web/scroll-range.js';
import { findCalls, literalArgument } from './scan.js';
const isRecord = (value) => typeof value === 'object' && value !== null && !Array.isArray(value);
/** The top-level properties of an object literal's source, or undefined for anything else. */
function propertiesOf(text) {
    const trimmed = text.trim();
    if (!trimmed.startsWith('{') || !trimmed.endsWith('}'))
        return undefined;
    const wrapped = `__jolt(${trimmed.slice(1, -1)})`;
    const call = findCalls(wrapped, new Set(['__jolt'])).find((found) => !found.start);
    if (!call || call.end !== wrapped.length)
        return undefined;
    const entries = new Map();
    for (const { text: entry } of call.args) {
        if (!entry.trim())
            continue;
        const match = /^\s*(['"]?)([\w$]+)\1\s*:([\s\S]+)$/.exec(entry);
        if (!match)
            return undefined;
        entries.set(match[2], match[3].trim());
    }
    return entries;
}
/** Where an element alignment sits on a view timeline, if a named range can say it. */
function viewOffset(value) {
    const [local, visible] = alignment(value);
    if (visible === 0.5)
        throw new TypeError('Alignments to the middle of the viewport keep the runtime.');
    return `${visible === 1 ? 'entry' : 'exit'}-crossing ${local * 100}%`;
}
/**
 * The keyframes a static `scrollLinked(motion, source, target, frames, options)` plays
 * on a scroll or view timeline, with and without reduced motion. The element of an
 * element range stays a runtime value: the compiled call passes it on.
 */
export function compileScroll(framesText, optionsText) {
    const frames = literalArgument(framesText === undefined ? undefined : { text: framesText });
    if (!frames || !isRecord(frames.value))
        throw new TypeError('The scroll keyframes are only known at runtime.');
    const literal = literalArgument(optionsText === undefined ? undefined : { text: optionsText });
    let options;
    let view;
    if (literal && isRecord(literal.value))
        options = literal.value;
    else {
        const entries = propertiesOf(optionsText ?? '');
        const range = propertiesOf(entries?.get('range') ?? '');
        if (!entries || !range || !range.has('element'))
            throw new TypeError('The scroll options are only known at runtime.');
        options = {};
        for (const [key, text] of entries) {
            if (key === 'range')
                continue;
            const value = literalArgument({ text });
            if (!value)
                throw new TypeError(`"${key}" is only known at runtime.`);
            options[key] = value.value;
        }
        const edges = {};
        for (const [key, text] of range) {
            if (key === 'element')
                continue;
            if (key !== 'start' && key !== 'end')
                throw new TypeError('An element scroll range takes element, start and end.');
            const value = literalArgument({ text });
            if (!value)
                throw new TypeError(`The range "${key}" is only known at runtime.`);
            edges[key] = value.value;
        }
        view = [viewOffset(edges.start ?? 'start end'), viewOffset(edges.end ?? 'end start')];
        options.range = [0, 1];
    }
    if (options.execution === 'scheduler')
        throw new TypeError('execution: "scheduler" asks for the scheduler.');
    const plan = scrollPlan(frames.value, options, view ? [0, 1] : undefined);
    const channels = [...plan.plans].map(([property, entry]) => ({
        property,
        points: entry.points,
    }));
    if (channels.some(({ property, points }) => property.startsWith('scale') && points.some((point) => point.value <= 0)))
        throw new TypeError('Scales that reach zero stay on the scheduler, as in the runtime.');
    const keyframes = (spatial) => {
        const rests = [];
        const entries = [];
        for (const { property, points } of channels)
            if (spatial || property === 'opacity')
                entries.push({ property, points, time: 0, paused: false });
            else
                rests.push({ property, value: points.at(-1).value });
        const result = compose(entries, rests, '', 6001);
        const list = result.frames.length
            ? result.frames
            : [0, 1].map((offset) => ({
                offset,
                transform: result.transform,
                opacity: Number(result.opacity),
            }));
        return list.map((frame) => ({
            offset: frame.offset,
            transform: String(frame.transform).trim(),
            opacity: Number(frame.opacity),
        }));
    };
    return {
        frames: keyframes(true),
        reduced: keyframes(false),
        axis: plan.axis,
        range: view ?? [`${plan.range[0]}px`, `${plan.range[1]}px`],
        ...(view ? { view: true } : {}),
    };
}
//# sourceMappingURL=scroll.js.map