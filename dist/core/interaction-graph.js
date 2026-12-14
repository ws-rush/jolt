import { assertDocument, inputChannels, propertyPlatforms, resolveParameters, } from './description.js';
import { DEFAULT_FRICTION } from './decay.js';
import { springPhysics } from './spring.js';
import { springs } from './transition.js';
/**
 * Wire format of a compiled interaction. Bump when the packed layout changes; every executor
 * rejects a program whose format it does not know. `benchmarks/interaction-program.md`
 * describes the layout.
 */
export const interactionFormat = 2;
/** Stands in for an open bound; the same limit native gestures use. */
export const interactionLimit = 1e9;
const inputCodes = { pan: 0, press: 1, pinch: 2, rotate: 3 };
const channelCodes = {
    x: 0,
    y: 1,
    velocityX: 2,
    velocityY: 3,
    active: 4,
    pressed: 5,
    pointerX: 6,
    pointerY: 7,
    scale: 8,
    velocity: 9,
    rotation: 10,
};
const dragAxes = { x: 0, y: 1, pinch: 2, rotate: 3 };
const operationCodes = {
    input: 0,
    constant: 1,
    map: 2,
    add: 3,
    sub: 4,
    mul: 5,
    div: 6,
    min: 7,
    max: 8,
    clamp: 9,
    abs: 10,
    sin: 11,
    cos: 12,
    velocity: 13,
};
/** The properties a graph binds. Transforms and opacity stay on the compositor everywhere. */
export const graphProperties = [
    'x',
    'y',
    'scale',
    'scaleX',
    'scaleY',
    'rotate',
    'rotateX',
    'rotateY',
    'opacity',
];
function increasing(map) {
    if (map.input.length < 2 || map.input.length !== map.output.length)
        throw new RangeError(process.env.NODE_ENV !== 'production' ? 'A mapping needs at least two input and output stops.' : joltErrorCode("JUTTM28"));
    if (map.input.at(-1) < map.input[0])
        return {
            input: [...map.input].reverse(),
            output: [...map.output].reverse(),
            clamp: map.clamp,
        };
    return map;
}
/**
 * Resolve an interaction of a validated document into the executor program. Throws when the
 * graph uses something the executors do not run (scroll inputs, color and layout bindings)
 * instead of silently dropping it.
 */
export function compileInteraction(document, name, options = {}) {
    assertDocument(document, { platform: options.platform });
    const source = document.interactions?.[name];
    if (!source)
        throw new TypeError(process.env.NODE_ENV !== 'production' ? `The document has no interaction "${name}".` : joltErrorCode("JWITIBO"));
    const parameters = options.parameters ?? {};
    const defaults = document.parameters ?? {};
    const graph = resolveParameters(source, parameters, defaults);
    const curves = resolveParameters(document.curves ?? {}, parameters, defaults);
    const scale = options.timeScale ?? 1;
    if (!Number.isFinite(scale) || scale <= 0)
        throw new RangeError(process.env.NODE_ENV !== 'production' ? 'timeScale must be a positive number.' : joltErrorCode("JV5BPYJ"));
    const physics = (ref, fallback) => {
        const curve = ref === undefined
            ? springs[fallback]
            : typeof ref === 'string'
                ? Object.hasOwn(springs, ref)
                    ? springs[ref]
                    : curves[ref]
                : ref;
        if (!curve)
            throw new TypeError(process.env.NODE_ENV !== 'production' ? `Unknown curve "${String(ref)}".` : joltErrorCode("JPIIP9I"));
        if (curve.type === 'tween' || curve.type === 'gravity')
            throw new TypeError(process.env.NODE_ENV !== 'production' ? 'Interaction values follow springs, not tweens or gravity.' : joltErrorCode("JJLPYYM"));
        const spring = curve;
        const result = springPhysics({
            stiffness: spring.stiffness,
            damping: spring.damping,
            mass: spring.mass,
            bounce: spring.bounce,
            duration: spring.duration,
        });
        return {
            stiffness: result.stiffness / (scale * scale),
            damping: result.damping / scale,
            mass: result.mass,
        };
    };
    const slots = [];
    const slot = (key) => {
        const index = slots.indexOf(key);
        if (index >= 0)
            return index;
        slots.push(key);
        return slots.length - 1;
    };
    const inputNames = Object.keys(graph.inputs);
    const inputs = inputNames.map((key) => {
        const input = graph.inputs[key];
        if (input.kind === 'scroll')
            throw new TypeError(process.env.NODE_ENV !== 'production' ? `Interaction input "${key}" is a scroll; executors run pan, press, pinch and rotate inputs.` : joltErrorCode("JJNXEB0"));
        if (input.kind === 'pan')
            slot(input.target);
        return {
            name: key,
            kind: input.kind,
            slot: slot(input.kind === 'pan' ? (input.handle ?? input.target) : input.target),
            axis: input.kind === 'pan' ? (input.axis ?? 'both') : 'both',
        };
    });
    const events = [];
    const event = (key) => {
        const index = events.indexOf(key);
        if (index >= 0)
            return index;
        events.push(key);
        return events.length - 1;
    };
    const values = graph.values ?? {};
    const order = [];
    const visiting = new Set();
    const channelsUsed = [];
    const visitRef = (ref) => {
        if (Object.hasOwn(values, ref))
            visit(ref);
        else if (!channelsUsed.includes(ref))
            channelsUsed.push(ref);
    };
    const visit = (key) => {
        if (order.includes(key) || visiting.has(key))
            return;
        visiting.add(key);
        const node = values[key];
        if (node.kind === 'spring')
            visitRef(node.follow);
        else if (node.kind === 'program')
            node.inputs.forEach(visitRef);
        visiting.delete(key);
        order.push(key);
    };
    for (const binding of graph.bindings)
        visitRef(binding.value);
    for (const item of Object.values(graph.events ?? {}))
        visitRef(item.value);
    for (const key of Object.keys(values))
        visit(key);
    const index = {};
    const packedNodes = [];
    let count = 0;
    for (const ref of channelsUsed) {
        const [input, channel] = ref.split('.');
        const at = inputNames.indexOf(input);
        const kind = inputs[at]?.kind;
        const code = channelCodes[channel];
        if (kind === undefined ||
            code === undefined ||
            !inputChannels[kind].includes(channel))
            throw new TypeError(process.env.NODE_ENV !== 'production' ? `Interaction channel "${ref}" is not executed.` : joltErrorCode("J1N9TJ2"));
        packedNodes.push(0, at, code);
        index[ref] = count++;
    }
    const draggedAxes = new Set();
    const initials = {};
    const drags = {};
    for (const key of order) {
        const node = values[key];
        if (node.kind === 'drag') {
            const at = inputNames.indexOf(node.input);
            const kind = inputs[at].kind;
            const axis = `${node.input}.${node.axis}`;
            if (draggedAxes.has(axis))
                throw new TypeError(kind === 'pan'
                    ? `Two values drag the ${node.axis} axis of "${node.input}".`
                    : `Two values follow the ${kind} "${node.input}".`);
            draggedAxes.add(axis);
            const [min, max] = (node.bounds ?? [-interactionLimit, interactionLimit]);
            if (!(min <= max))
                throw new RangeError(process.env.NODE_ENV !== 'production' ? `Value "${key}" has unordered bounds.` : joltErrorCode("JVLRM45"));
            const initial = Math.min(max, Math.max(min, node.initial ?? (kind === 'pinch' ? 1 : 0)));
            const release = node.release;
            const spring = physics(release?.spring, 'smooth');
            const friction = release?.friction ?? DEFAULT_FRICTION;
            const projection = release ? 1 / (1000 * -Math.log(friction)) : 0;
            const snaps = [...(release?.snap ?? [])];
            initials[count] = packedNodes.length + 4;
            drags[count] = { input: at, min, max, stops: [...snaps] };
            packedNodes.push(1, at, kind === 'pan' ? dragAxes[node.axis] : dragAxes[kind], node.start === 'pointer' ? 1 : 0, initial, min, max, node.rubberband ?? 0, spring.stiffness, spring.damping, spring.mass, projection, snaps.length, ...snaps);
            const dismiss = release?.dismiss;
            if (!dismiss)
                packedNodes.push(-1);
            else {
                let smaller, larger;
                if (Array.isArray(dismiss.to))
                    [smaller, larger] = dismiss.to;
                else {
                    const to = dismiss.to;
                    const low = snaps.length ? Math.min(...snaps) : initial;
                    const high = snaps.length ? Math.max(...snaps) : initial;
                    if (to > high)
                        larger = to;
                    else if (to < low)
                        smaller = to;
                    else
                        throw new RangeError(process.env.NODE_ENV !== 'production' ? `Value "${key}" dismisses to ${to}, which is not past its outermost stop.` : joltErrorCode("JB1VLE3"));
                }
                packedNodes.push(event(dismiss.event), smaller === undefined ? 0 : 1, smaller ?? 0, larger === undefined ? 0 : 1, larger ?? 0, dismiss.distance ?? -1, dismiss.velocity ?? -1);
            }
        }
        else if (node.kind === 'spring') {
            const spring = physics(node.spring, 'smooth');
            packedNodes.push(2, index[node.follow], node.initial === undefined ? 0 : 1, node.initial ?? 0, spring.stiffness, spring.damping, spring.mass);
        }
        else {
            packedNodes.push(3, node.inputs.length, ...node.inputs.map((ref) => index[ref]));
            packedNodes.push(node.program.length);
            for (const instruction of node.program) {
                const code = operationCodes[instruction.op];
                if (instruction.op === 'constant')
                    packedNodes.push(code, 0, -1, instruction.value);
                else if (instruction.op === 'map') {
                    const map = increasing({
                        input: [...instruction.input],
                        output: [...instruction.output],
                        clamp: instruction.clamp,
                    });
                    packedNodes.push(code, instruction.a, -1, 0, map.input.length, map.clamp ? 1 : 0);
                    packedNodes.push(...map.input, ...map.output);
                }
                else
                    packedNodes.push(code, instruction.a, 'b' in instruction && instruction.b !== undefined ? instruction.b : -1, 'maximum' in instruction && instruction.maximum !== undefined
                        ? instruction.maximum
                        : 0);
            }
        }
        index[key] = count++;
    }
    const crossings = [];
    const motions = [];
    let crossingCount = 0, motionCount = 0;
    for (const [key, item] of Object.entries(graph.events ?? {})) {
        if ('on' in item) {
            motions.push(event(key), index[item.value], item.on === 'release' ? 0 : 1);
            motionCount++;
            continue;
        }
        crossings.push(event(key), index[item.value], item.crosses, item.direction === 'up' ? 1 : item.direction === 'down' ? -1 : 0);
        crossingCount++;
    }
    const bindings = [];
    for (const binding of graph.bindings) {
        const property = binding.property;
        if (!graphProperties.includes(property))
            throw new TypeError(propertyPlatforms(property)
                ? `Interaction graphs bind transforms and opacity; "${property}" is not executed.`
                : `Unknown property "${property}".`);
        const map = binding.map
            ? increasing({
                input: [...binding.map.input],
                output: [...binding.map.output],
                clamp: binding.map.clamp ?? true,
            })
            : null;
        const target = slot(binding.target);
        for (const each of property === 'scale'
            ? ['scaleX', 'scaleY']
            : [property])
            bindings.push({ slot: target, property: each, node: index[binding.value], map });
    }
    const packed = [
        interactionFormat,
        inputs.length,
        count,
        crossingCount,
        events.length,
        motionCount,
        ...inputs.flatMap((input) => [
            inputCodes[input.kind],
            input.axis === 'x' ? 0 : input.axis === 'y' ? 1 : 2,
        ]),
        ...packedNodes,
        ...crossings,
        ...motions,
    ];
    if (!packed.every(Number.isFinite))
        throw new RangeError(process.env.NODE_ENV !== 'production' ? 'An interaction resolved to a value that is not finite.' : joltErrorCode("JIB2V5C"));
    const header = 6 + inputs.length * 2;
    for (const node of Object.keys(initials))
        initials[Number(node)] += header;
    return { packed, slots, inputs, bindings, events, values: index, initials, drags };
}
import { errorCode as joltErrorCode } from './error-code.js'
//# sourceMappingURL=interaction-graph.js.map