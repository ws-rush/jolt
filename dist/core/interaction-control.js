const prefix = 'jolt:accessibility:';
/** Relation kind of each input kind, as `gestureRelations` names recognizers. */
export const recognizerKinds = {
    pan: 'pan',
    pinch: 'pinch',
    rotate: 'rotate',
    press: 'tap',
};
/** The document with one settle event per accessible value, so the spoken value follows drags. */
export function accessibleDocument(document, name, accessibility) {
    if (accessibility === undefined)
        return document;
    if (!accessibility || typeof accessibility !== 'object')
        throw new TypeError(process.env.NODE_ENV !== 'production' ? 'accessibility must map slots to accessible values.' : joltErrorCode("JMABWJ2"));
    const interaction = document.interactions?.[name];
    if (!interaction)
        return document;
    const events = { ...interaction.events };
    for (const entry of Object.values(accessibility)) {
        if (!entry || typeof entry !== 'object' || typeof entry.value !== 'string')
            throw new TypeError(process.env.NODE_ENV !== 'production' ? 'Each accessible slot needs the name of a drag value.' : joltErrorCode("JVMC8VS"));
        if (settleOf(events, entry.value) === undefined)
            events[prefix + entry.value] = { value: entry.value, on: 'settle' };
    }
    return {
        ...document,
        interactions: { ...document.interactions, [name]: { ...interaction, events } },
    };
}
const settleOf = (events, value) => Object.entries(events).find(([, event]) => 'on' in event && event.on === 'settle' && event.value === value)?.[0];
/** True for events the adapter added for itself; they never reach application handlers. */
export const internalEvent = (event) => event.startsWith(prefix);
export function accessiblePlan(compiled, document, name, accessibility) {
    if (!accessibility)
        return [];
    const declared = document.interactions?.[name]?.events ?? {};
    return Object.entries(accessibility).map(([slot, entry]) => {
        const at = compiled.slots.indexOf(slot);
        if (at < 0)
            throw new TypeError(process.env.NODE_ENV !== 'production' ? `The interaction has no "${slot}" slot.` : joltErrorCode("JCR741J"));
        const node = compiled.values[entry.value];
        const drag = node === undefined ? undefined : compiled.drags[node];
        if (node === undefined || !drag)
            throw new TypeError(process.env.NODE_ENV !== 'production' ? `Accessible value "${entry.value}" must be a drag value.` : joltErrorCode("JKRYFYQ"));
        const stops = [...(entry.stops ?? drag.stops)];
        if (stops.length < 2 || !stops.every(Number.isFinite))
            throw new TypeError(process.env.NODE_ENV !== 'production' ? `Accessible value "${entry.value}" needs two or more finite stops.` : joltErrorCode("JQI0NSX"));
        if (entry.activate !== undefined && !Number.isFinite(entry.activate))
            throw new TypeError(process.env.NODE_ENV !== 'production' ? 'The activate target must be a finite number.' : joltErrorCode("JGM5C3N"));
        if (entry.describe !== undefined && typeof entry.describe !== 'function')
            throw new TypeError(process.env.NODE_ENV !== 'production' ? 'describe must be a function.' : joltErrorCode("JWLVQCB"));
        if (entry.label !== undefined && typeof entry.label !== 'string')
            throw new TypeError(process.env.NODE_ENV !== 'production' ? 'label must be a string.' : joltErrorCode("J8RHO3D"));
        const actions = entry.actions ?? {};
        if (!actions ||
            typeof actions !== 'object' ||
            Object.values(actions).some((label) => label !== undefined && typeof label !== 'string'))
            throw new TypeError(process.env.NODE_ENV !== 'production' ? 'actions must name each action with a string.' : joltErrorCode("JM5PPC1"));
        const release = Object.entries(declared).find(([, event]) => 'on' in event && event.on === 'release' && event.value === entry.value)?.[0];
        return {
            slot: at,
            node,
            value: entry.value,
            stops,
            label: entry.label,
            describe: entry.describe,
            activate: entry.activate,
            actions: {
                next: actions.next ?? 'Next',
                previous: actions.previous ?? 'Previous',
                activate: actions.activate ?? 'Activate',
            },
            settled: compiled.events.indexOf(settleOf(declared, entry.value) ?? prefix + entry.value),
            release: release === undefined ? -1 : compiled.events.indexOf(release),
        };
    });
}
/** Index of the stop nearest to `value`. */
export function nearestStop(stops, value) {
    let best = 0;
    for (let i = 1; i < stops.length; i++)
        if (Math.abs(stops[i] - value) < Math.abs(stops[best] - value))
            best = i;
    return best;
}
/** The stop one step from `value`, or undefined at either end. */
export function stepStop(stops, value, direction) {
    const next = nearestStop(stops, value) + direction;
    return next < 0 || next >= stops.length ? undefined : stops[next];
}
export function spokenValue(plan, value) {
    const index = nearestStop(plan.stops, value);
    const stop = plan.stops[index];
    return plan.describe
        ? String(plan.describe(stop, index))
        : `${index + 1} of ${plan.stops.length}`;
}
/** Validate a `to()` call against the compiled graph; returns the node. */
export function targetNode(compiled, name, target, options) {
    const node = compiled.values[name];
    if (node === undefined || !compiled.drags[node])
        throw new TypeError(process.env.NODE_ENV !== 'production' ? `"${name}" is not a drag value of the interaction.` : joltErrorCode("J5AYS9S"));
    if (!Number.isFinite(target))
        throw new RangeError(process.env.NODE_ENV !== 'production' ? 'The target must be a finite number.' : joltErrorCode("JVJW3JI"));
    if (options !== undefined && (!options || typeof options !== 'object'))
        throw new TypeError(process.env.NODE_ENV !== 'production' ? 'to() options must be an object.' : joltErrorCode("JMOK5FP"));
    const velocity = options?.velocity;
    if (velocity !== undefined && !Number.isFinite(velocity))
        throw new RangeError(process.env.NODE_ENV !== 'production' ? 'The velocity must be a finite number.' : joltErrorCode("JQTNPD8"));
    if (options?.animated !== undefined && typeof options.animated !== 'boolean')
        throw new TypeError(process.env.NODE_ENV !== 'production' ? 'animated must be boolean.' : joltErrorCode("JC8EH2S"));
    return { node, velocity: velocity ?? Number.NaN, animated: options?.animated ?? true };
}
/** The one input of a relation kind, or an error that names the inputs to choose from. */
export function inputOfKind(compiled, kind) {
    const matches = compiled.inputs
        .map((input, index) => ({ input, index }))
        .filter(({ input }) => recognizerKinds[input.kind] === kind);
    if (!matches.length)
        throw new TypeError(process.env.NODE_ENV !== 'production' ? `The interaction has no ${kind} input.` : joltErrorCode("JXNM9N5"));
    if (matches.length > 1)
        throw new TypeError(process.env.NODE_ENV !== 'production' ? `The interaction has ${matches.length} ${kind} inputs; relate one with interaction.input(name).` : joltErrorCode("J0RKW21"));
    return matches[0].index;
}
export function inputNamed(compiled, name) {
    const index = compiled.inputs.findIndex((input) => input.name === name);
    if (index < 0)
        throw new TypeError(process.env.NODE_ENV !== 'production' ? `The interaction has no input "${name}".` : joltErrorCode("JANT6AT"));
    return index;
}
import { errorCode as joltErrorCode } from './error-code.js'
//# sourceMappingURL=interaction-control.js.map