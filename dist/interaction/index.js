import { Application, Trace, View, isAndroid } from '@nativescript/core';
import { registerGestureEndpoints, } from '../core/gesture-relations.js';
import { accessibleDocument, accessiblePlan, inputNamed, inputOfKind, internalEvent, recognizerKinds, spokenValue, stepStop, targetNode, } from '../core/interaction-control.js';
import { compileInteraction, } from '../core/interaction-graph.js';
import { sheetActions } from '../bottom-sheet/native.js';
import { onReducedMotion, reducedMotion, timeScale } from '../config.js';
import { retainInteractiveLayout } from '../driver/ios-layout.js';
import { nativeGestureEndpoints } from '../gesture-relations-native.js';
import { retainBound } from '../live-spring-driver.js';
function available() {
    return isAndroid
        ? typeof org !== 'undefined' &&
            typeof org.rafaelaugusto?.jolt?.InteractionGraph === 'function'
        : typeof JoltInteractionGraph !== 'undefined';
}
const bindingList = (compiled) => JSON.stringify(compiled.bindings.map(({ node, property, map }) => ({ node, property, map })));
function attachNative(compiled, packed, views, reduced, onEvent) {
    const native = (slot) => views[compiled.slots[slot]].nativeViewProtected;
    const inputs = compiled.inputs.map((input) => native(input.slot));
    const bound = compiled.bindings.map((binding) => native(binding.slot));
    const bindings = bindingList(compiled);
    const program = JSON.stringify(packed);
    if (isAndroid) {
        for (const input of compiled.inputs)
            if (input.kind !== 'press' &&
                !(native(input.slot) instanceof org.rafaelaugusto.jolt.GestureSurface))
                throw new TypeError(process.env.NODE_ENV !== 'production' ? `The ${input.kind} slot "${compiled.slots[input.slot]}" must be a GestureSurface on Android.` : joltErrorCode("JFT6M29"));
        const Graph = org.rafaelaugusto.jolt.InteractionGraph;
        const inputViews = Array.create(android.view.View, inputs.length);
        const previous = Array.create(android.view.View.OnTouchListener, inputs.length);
        compiled.inputs.forEach((input, i) => {
            inputViews[i] = inputs[i];
            const listener = input.kind === 'press'
                ? views[compiled.slots[input.slot]].touchListener
                : undefined;
            if (listener)
                previous[i] = listener;
        });
        const bindingViews = Array.create(android.view.View, bound.length);
        bound.forEach((view, i) => (bindingViews[i] = view));
        const graph = new Graph(program, inputViews, previous, bindings, bindingViews, reduced, new Graph.Listener({ onEvent }));
        return {
            get frames() {
                return graph.getFrames();
            },
            get events() {
                return graph.getEvents();
            },
            value: (node) => graph.value(node),
            velocity: (node) => graph.velocity(node),
            to: (node, target, velocity, animated) => graph.to(node, target, velocity, animated),
            recognizer: (input) => graph.recognizer(input),
            replace: (next, list) => graph.replace(next, list),
            setReduced: (value) => graph.setReduced(value),
            setEnabled: (value) => graph.setEnabled(value),
            cancel: () => graph.cancel(),
            dispose: () => graph.dispose(),
        };
    }
    const graph = JoltInteractionGraph.attachInputsBindingsViewsReducedOnEvent(program, NSArray.arrayWithArray(inputs), bindings, NSArray.arrayWithArray(bound), reduced, onEvent);
    return {
        get frames() {
            return graph.frames;
        },
        get events() {
            return graph.events;
        },
        value: (node) => graph.value(node),
        velocity: (node) => graph.velocity(node),
        to: (node, target, velocity, animated) => graph.toTargetVelocityAnimated(node, target, velocity, animated),
        recognizer: (input) => graph.recognizer(input),
        replace: (next, list) => graph.replaceBindings(next, list),
        setReduced: (value) => graph.setReduced(value),
        setEnabled: (value) => graph.setEnabled(value),
        cancel: () => graph.cancel(),
        dispose: () => graph.dispose(),
    };
}
/** Adjustable trait and increment/decrement where iOS 17 offers them; custom actions everywhere. */
function adjustable(view, plan, step, activate) {
    const original = {
        accessible: view.accessible,
        role: view.accessibilityRole,
        label: view.accessibilityLabel,
        value: view.accessibilityValue,
    };
    view.accessible = true;
    view.accessibilityRole = 'adjustable';
    if (plan.label !== undefined)
        view.accessibilityLabel = plan.label;
    const releaseActions = sheetActions(view, [
        { label: plan.actions.next, run: () => step(1) },
        { label: plan.actions.previous, run: () => step(-1) },
        ...(activate ? [{ label: plan.actions.activate, run: activate }] : []),
    ]);
    const native = view.nativeViewProtected;
    const blocks = !isAndroid &&
        typeof native?.respondsToSelector === 'function' &&
        native.respondsToSelector('setAccessibilityIncrementBlock:');
    if (blocks) {
        native.accessibilityIncrementBlock = () => step(1);
        native.accessibilityDecrementBlock = () => step(-1);
        if (activate)
            native.accessibilityActivateBlock = () => {
                activate();
                return true;
            };
    }
    return () => {
        releaseActions();
        if (blocks) {
            native.accessibilityIncrementBlock = null;
            native.accessibilityDecrementBlock = null;
            native.accessibilityActivateBlock = null;
        }
        view.accessible = original.accessible;
        view.accessibilityRole = original.role;
        view.accessibilityLabel = original.label;
        view.accessibilityValue = original.value;
    };
}
/**
 * Run interaction `name` of a motion document on native views. Input, springs, release rules
 * and bindings execute natively every frame; only the declared events call into JavaScript.
 *
 * ```ts
 * interaction(document, 'card', { card: surface }, { parameters: { width: 320 } })
 * ```
 */
export function interaction(document, name, views, options = {}) {
    if (!views || typeof views !== 'object')
        throw new TypeError(process.env.NODE_ENV !== 'production' ? 'interaction() needs the views for its slots.' : joltErrorCode("JN6AC02"));
    if (!options || typeof options !== 'object')
        throw new TypeError(process.env.NODE_ENV !== 'production' ? 'Interaction options must be an object.' : joltErrorCode("JMXILZT"));
    let parameters = { ...options.parameters };
    const platform = isAndroid ? 'android' : 'ios';
    const source = accessibleDocument(document, name, options.accessibility);
    const compile = () => compileInteraction(source, name, { parameters, platform, timeScale: timeScale() });
    let compiled = compile();
    for (const slot of compiled.slots)
        if (!(views[slot] instanceof View))
            throw new TypeError(process.env.NODE_ENV !== 'production' ? `The interaction needs a view for its "${slot}" slot.` : joltErrorCode("J8MPNXQ"));
    const handlers = options.on ?? {};
    for (const [event, handler] of Object.entries(handlers)) {
        if (!compiled.events.includes(event) || internalEvent(event))
            throw new TypeError(process.env.NODE_ENV !== 'production' ? `The interaction declares no "${event}" event.` : joltErrorCode("JOGSU62"));
        if (typeof handler !== 'function')
            throw new TypeError(process.env.NODE_ENV !== 'production' ? `The "${event}" handler must be a function.` : joltErrorCode("JL50U4P"));
    }
    let plans = accessiblePlan(compiled, document, name, options.accessibility);
    if (!available())
        throw new Error(process.env.NODE_ENV !== 'production' ? 'Rebuild the native app to run interaction graphs.' : joltErrorCode("JM56YKE"));
    const slotViews = compiled.slots.map((slot) => views[slot]);
    const unique = [...new Set(slotViews)];
    let graph, held = false, suspended = false, ended = false, framesBefore = 0, delivered = 0, releases = [];
    let kept = {};
    const last = {};
    const lastVelocity = {};
    const endpoints = new Map();
    const call = (event, value) => {
        if (event === undefined)
            return;
        try {
            handlers[event]?.(value);
        }
        catch (error) {
            Trace.write(`Jolt interaction event failed: ${String(error)}`, Trace.categories.Error, Trace.messageType.error);
        }
    };
    const speak = (plan, value) => {
        slotViews[plan.slot].accessibilityValue = spokenValue(plan, value);
    };
    const deliver = (event, value) => {
        if (ended)
            return;
        delivered++;
        const named = compiled.events[event];
        for (const plan of plans)
            if (plan.settled === event)
                speak(plan, value);
        if (named !== undefined && !internalEvent(named))
            call(named, value);
    };
    const remember = () => {
        if (!graph)
            return;
        for (const node of Object.keys(compiled.initials).map(Number))
            kept[node] = graph.value(node);
        for (const index of Object.values(compiled.values)) {
            last[index] = graph.value(index);
            lastVelocity[index] = graph.velocity(index);
        }
    };
    const program = (target) => {
        const packed = [...target.packed];
        for (const [node, value] of Object.entries(kept)) {
            const at = target.initials[Number(node)];
            if (at !== undefined)
                packed[at] = value;
        }
        return packed;
    };
    const forgetEndpoints = () => {
        for (const peers of endpoints.values())
            peers.dispose();
        endpoints.clear();
    };
    const detach = () => {
        const previous = graph;
        if (!previous)
            return;
        remember();
        framesBefore += previous.frames;
        forgetEndpoints();
        graph = undefined;
        previous.cancel();
        previous.dispose();
        releases.forEach((release) => release());
        releases = [];
    };
    const move = (plan, target) => {
        if (!graph)
            return;
        graph.to(plan.node, target, Number.NaN, true);
        speak(plan, target);
        if (plan.release >= 0) {
            delivered++;
            call(compiled.events[plan.release], target);
        }
    };
    const attach = () => {
        if (ended ||
            graph ||
            slotViews.some((view) => !view.isLoaded || !view.nativeViewProtected))
            return;
        graph = attachNative(compiled, program(compiled), views, reducedMotion(), deliver);
        for (const binding of compiled.bindings) {
            const view = slotViews[binding.slot];
            releases.push(retainBound(view.nativeViewProtected));
            if (!isAndroid)
                releases.push(retainInteractiveLayout(view));
        }
        for (const plan of plans) {
            const value = () => graph?.value(plan.node) ?? 0;
            speak(plan, value());
            releases.push(adjustable(slotViews[plan.slot], plan, (direction) => {
                const target = stepStop(plan.stops, value(), direction);
                if (target !== undefined)
                    move(plan, target);
            }, plan.activate === undefined ? undefined : () => move(plan, plan.activate)));
        }
        if (held || suspended)
            graph.setEnabled(false);
    };
    const suspend = () => {
        suspended = true;
        graph?.setEnabled(false);
    };
    const resume = () => {
        suspended = false;
        if (!held)
            graph?.setEnabled(true);
    };
    const releaseReduced = onReducedMotion((reduced) => graph?.setReduced(reduced));
    for (const view of unique) {
        view.on('loaded', attach);
        view.on('unloaded', detach);
    }
    Application.on(Application.suspendEvent, suspend);
    Application.on(Application.resumeEvent, resume);
    const endpoint = (index) => {
        if (!graph || ended)
            throw new TypeError(process.env.NODE_ENV !== 'production' ? 'The interaction must be mounted to relate its inputs.' : joltErrorCode("JIBRPXB"));
        let peers = endpoints.get(index);
        if (!peers) {
            const current = graph;
            peers = nativeGestureEndpoints(() => current.recognizer(index));
            endpoints.set(index, peers);
        }
        return peers.endpoint(recognizerKinds[compiled.inputs[index].kind]);
    };
    const relate = (index, kind) => {
        const input = compiled.inputs[index];
        if (kind !== undefined && kind !== recognizerKinds[input.kind])
            throw new TypeError(process.env.NODE_ENV !== 'production' ? `Input "${input.name}" is a ${input.kind} input.` : joltErrorCode("JHH9QJ0"));
        return endpoint(index);
    };
    const named = new Map();
    const control = {
        value(key) {
            const index = compiled.values[key];
            if (index === undefined)
                throw new TypeError(process.env.NODE_ENV !== 'production' ? `The interaction has no value "${key}".` : joltErrorCode("JOBRMKA"));
            return graph ? graph.value(index) : (last[index] ?? kept[index] ?? 0);
        },
        velocity(key) {
            const index = compiled.values[key];
            if (index === undefined)
                throw new TypeError(process.env.NODE_ENV !== 'production' ? `The interaction has no value "${key}".` : joltErrorCode("JOBRMKA"));
            return graph ? graph.velocity(index) : (lastVelocity[index] ?? 0);
        },
        to(key, target, settings) {
            const { node, velocity, animated } = targetNode(compiled, key, target, settings);
            if (ended)
                return;
            if (graph)
                graph.to(node, target, velocity, animated);
            else {
                const { min, max } = compiled.drags[node];
                kept[node] = Math.max(min, Math.min(max, target));
                last[node] = kept[node];
            }
        },
        input(key) {
            const index = inputNamed(compiled, key);
            let handle = named.get(key);
            if (!handle) {
                handle = Object.freeze({ name: key, kind: compiled.inputs[index].kind });
                named.set(key, handle);
                registerGestureEndpoints(handle, (kind) => relate(inputNamed(compiled, key), kind));
            }
            return handle;
        },
        get frames() {
            return framesBefore + (graph?.frames ?? 0);
        },
        get events() {
            return delivered;
        },
        get paused() {
            return held;
        },
        get disposed() {
            return ended;
        },
        update(next) {
            if (ended)
                return;
            parameters = { ...parameters, ...next };
            const replacement = compile();
            const nextPlans = accessiblePlan(replacement, document, name, options.accessibility);
            if (graph) {
                remember();
                try {
                    graph.replace(JSON.stringify(program(replacement)), bindingList(replacement));
                    compiled = replacement;
                    plans = nextPlans;
                    for (const plan of plans)
                        speak(plan, graph.value(plan.node));
                    return;
                }
                catch {
                    detach();
                    compiled = replacement;
                    plans = nextPlans;
                    attach();
                    return;
                }
            }
            compiled = replacement;
            plans = nextPlans;
        },
        cancel() {
            graph?.cancel();
        },
        pause() {
            held = true;
            graph?.setEnabled(false);
        },
        play() {
            held = false;
            if (!suspended)
                graph?.setEnabled(true);
        },
        dispose() {
            if (ended)
                return;
            detach();
            ended = true;
            releaseReduced();
            for (const view of unique) {
                view.off('loaded', attach);
                view.off('unloaded', detach);
            }
            Application.off(Application.suspendEvent, suspend);
            Application.off(Application.resumeEvent, resume);
            kept = {};
        },
    };
    registerGestureEndpoints(control, (kind) => {
        if (kind === undefined && compiled.inputs.length !== 1)
            throw new TypeError(process.env.NODE_ENV !== 'production' ? 'Name the recognizer kind, or relate interaction.input(name).' : joltErrorCode("JHJM2DD"));
        return relate(kind === undefined ? 0 : inputOfKind(compiled, kind), kind);
    });
    try {
        attach();
    }
    catch (error) {
        control.dispose();
        throw error;
    }
    return control;
}
import { errorCode as joltErrorCode } from '../core/error-code.js'
//# sourceMappingURL=index.js.map