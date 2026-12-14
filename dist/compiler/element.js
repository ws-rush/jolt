import { entranceCss, inViewCss, interactionCss, planWebMotion, stateGroups, } from './web.js';
import { staticCall } from './scan.js';
/** The animation of an entrance or in-view declaration. */
export function entrance(value) {
    if (Array.isArray(value)) {
        const call = staticCall(value[0], value[1]);
        if (call && value.length <= 2)
            return call;
    }
    else {
        const call = staticCall(value);
        if (call)
            return call;
    }
    throw new TypeError('Expected a preset name or keyframes, alone or with options.');
}
const isRecord = (value) => typeof value === 'object' && value !== null && !Array.isArray(value);
/** Hover or press values with an optional transition: `[values, transition]`. */
export function state(value, fallback) {
    if (value === undefined && fallback)
        return { values: fallback };
    const [values, transition] = Array.isArray(value) ? value : [value];
    if (!isRecord(values) ||
        (transition !== undefined && typeof transition !== 'string' && !isRecord(transition)))
        throw new TypeError('Expected values, alone or with a transition.');
    return transition === undefined
        ? { values }
        : { values, transition: transition };
}
/** Press values as the framework adapters take them: `[values, { transition }]`. */
export function adapterPress(value) {
    if (value === undefined)
        return { values: { scale: 0.96 } };
    const [values, options] = Array.isArray(value) ? value : [value];
    if (!isRecord(values) || (options !== undefined && !isRecord(options)))
        throw new TypeError('Expected values, alone or with press options.');
    for (const [key, setting] of Object.entries(options ?? {})) {
        if (key === 'transition')
            continue;
        if (key === 'haptic' && setting === false)
            continue;
        if ((key === 'disabled' || key === 'loading') && setting === false)
            continue;
        if (key === 'haptic')
            throw new TypeError('Haptic feedback needs the runtime.');
        if (key === 'disabled' || key === 'loading')
            throw new TypeError(`A ${key} press needs the runtime.`);
        throw new TypeError(`Unknown press option "${key}".`);
    }
    const transition = options?.transition;
    if (transition !== undefined && typeof transition !== 'string' && !isRecord(transition))
        throw new TypeError('Expected a transition or a spring name.');
    return transition === undefined
        ? { values }
        : { values, transition: transition };
}
/**
 * Resolves the motion declared on one element to CSS: an entrance or in-view class, and
 * one class for hover and press feedback. Declarations that cannot compile are returned
 * as failures and keep their runtime binding.
 */
export function planElement(declarations, options = {}) {
    const plan = {
        classes: [],
        compiled: [],
        failures: [],
        rules: [],
        fallbacks: [],
    };
    const fail = (declaration, error) => plan.failures.push({
        source: declaration.source,
        kind: declaration.kind,
        reason: typeof error === 'string' ? error : error.message,
    });
    let hover, press;
    const interactions = [];
    const entrances = [];
    const seen = new Set();
    for (const declaration of declarations) {
        const { kind, value } = declaration;
        try {
            if (seen.has(kind))
                throw new TypeError(`The element declares ${kind} twice.`);
            seen.add(kind);
            if (typeof value === 'string')
                throw new TypeError(value);
            if (kind === 'hover')
                hover = state(value.value);
            else if (kind === 'press')
                press =
                    declaration.options === 'adapter'
                        ? adapterPress(value.value)
                        : state(value.value, { scale: 0.96 });
            else
                entrances.push({ declaration, call: entrance(value.value) });
            if (kind === 'hover' || kind === 'press')
                interactions.push(declaration);
        }
        catch (error) {
            fail(declaration, error);
        }
    }
    if (seen.has('enter') && seen.has('inview')) {
        for (const { declaration } of entrances)
            fail(declaration, 'An element enters either when it renders or in view.');
        entrances.length = 0;
    }
    let released = [];
    if (interactions.length)
        try {
            const rule = interactionCss(hover, press);
            released = [...stateGroups(hover), ...stateGroups(press)];
            plan.rules.push([rule.className, rule.css]);
            plan.classes.push(rule.className);
            plan.compiled.push(...interactions.map((declaration) => declaration.source));
        }
        catch (error) {
            for (const declaration of interactions)
                fail(declaration, error);
        }
    for (const { declaration, call } of entrances)
        try {
            const motion = planWebMotion(call.animation, call.options);
            const inView = declaration.kind === 'inview';
            const rule = inView
                ? inViewCss(motion, options.inViewRange, released)
                : entranceCss(motion, released);
            if (inView && options.runtimeFallback !== false)
                plan.fallbacks.push([rule.className, call]);
            plan.rules.push([rule.className, rule.css]);
            plan.classes.unshift(rule.className);
            plan.compiled.push(declaration.source);
        }
        catch (error) {
            fail(declaration, error);
        }
    return plan;
}
/** The statement that loads the in-view fallback where view timelines are missing. */
export function fallbackStatement(fallbacks, options = {}) {
    if (!fallbacks.size)
        return '';
    const module = JSON.stringify(options.fallbackModule ?? '@rafaelaugusto/jolt/web/compiled');
    return `if (typeof CSS == 'object' && !CSS.supports('animation-timeline: view()')) import(${module}).then((jolt) => jolt.inViewFallback(${JSON.stringify(Object.fromEntries(fallbacks))}))\n`;
}
export function applyEdits(source, edits) {
    let code = source;
    for (const edit of [...edits].sort((a, b) => b.start - a.start || b.end - a.end))
        code = code.slice(0, edit.start) + edit.text + code.slice(edit.end);
    return code;
}
//# sourceMappingURL=element.js.map