import { bezierOf, easingName, isEasingName, } from './easing.js';
import { presets } from './presets.js';
import { scalarProgram } from './scalar-program.js';
import { springs } from './transition.js';
export const descriptionVersion = 1;
export const inputChannels = {
    pan: ['x', 'y', 'velocityX', 'velocityY', 'active', 'pointerX', 'pointerY'],
    press: ['pressed'],
    pinch: ['scale', 'velocity', 'active'],
    rotate: ['rotation', 'velocity', 'active'],
    scroll: ['offset', 'velocity'],
};
export const portableProperties = [
    'opacity',
    'x',
    'y',
    'scale',
    'scaleX',
    'scaleY',
    'rotate',
    'rotateX',
    'rotateY',
    'backgroundColor',
    'borderColor',
    'color',
    'borderRadius',
    'borderWidth',
];
const everywhere = ['ios', 'android', 'web'];
const iosAndWeb = ['ios', 'web'];
const android = ['android'];
const web = ['web'];
const platformsByProperty = new Map([
    ...portableProperties.map((property) => [property, everywhere]),
    ...['shadowOpacity', 'shadowRadius', 'shadowOffsetX', 'shadowOffsetY'].map((property) => [property, iosAndWeb]),
    ['elevation', android],
    ['translationZ', android],
]);
const webProperty = /^(shadowColor|border(Top|Right|Bottom|Left)(Color|Width)|border(TopLeft|TopRight|BottomRight|BottomLeft)Radius[XY]?)$/;
const colorProperty = /(^color|Color)$/;
/** The platforms a keyframe property plays on, or undefined when none knows it. */
export function propertyPlatforms(property) {
    return (platformsByProperty.get(property) ?? (webProperty.test(property) ? web : undefined));
}
const isRecord = (value) => typeof value === 'object' && value !== null && !Array.isArray(value);
const isSpringName = (name) => typeof name === 'string' && Object.hasOwn(springs, name);
const isParameterRef = (value) => isRecord(value) && typeof value.param === 'string';
const curveKeys = new Set([
    'type',
    'delay',
    'repeat',
    'repeatType',
    'repeatDelay',
    'duration',
    'ease',
    'times',
    'easeTrack',
    'stiffness',
    'damping',
    'mass',
    'bounce',
    'velocity',
    'acceleration',
    'restitution',
]);
const springOnly = ['stiffness', 'damping', 'mass', 'bounce'];
const tweenOnly = ['ease', 'times', 'easeTrack'];
const gravityOnly = ['acceleration', 'restitution'];
const motionKeys = new Set([
    'keyframes',
    'path',
    'orient',
    'transition',
    'properties',
    'stagger',
    'relative',
    'layer',
    'haptic',
]);
class Validation {
    document;
    platform;
    issues = [];
    constructor(document, platform) {
        this.document = document;
        this.platform = platform;
    }
    fail(path, message) {
        this.issues.push({ path, message });
    }
    amount(path, value, check, rule) {
        if (isParameterRef(value)) {
            const parameters = this.document.parameters;
            if (!isRecord(parameters) || !Object.hasOwn(parameters, value.param))
                this.fail(path, `Parameter "${value.param}" is not declared.`);
            for (const key of ['scale', 'offset', 'min', 'max'])
                if (value[key] !== undefined && !Number.isFinite(value[key]))
                    this.fail(`${path}.${key}`, 'Must be a finite number.');
            return;
        }
        if (typeof value !== 'number' || !Number.isFinite(value))
            return this.fail(path, 'Must be a finite number or a parameter.');
        if (check && !check(value))
            this.fail(path, `Must be ${rule}.`);
    }
    easing(path, ease) {
        if (isEasingName(ease))
            return;
        if (Array.isArray(ease) && ease.length === 4) {
            if (!ease.every(Number.isFinite))
                return this.fail(path, 'Control points must be finite.');
            if (ease[0] < 0 || ease[0] > 1 || ease[2] < 0 || ease[2] > 1)
                this.fail(path, 'Control point x values must be between 0 and 1.');
            return;
        }
        if (isRecord(ease) && Array.isArray(ease.samples)) {
            if (ease.samples.length < 2 || !ease.samples.every(Number.isFinite))
                this.fail(path, 'Samples need at least two finite numbers.');
            return;
        }
        this.fail(path, 'Must be an easing name, four control points or { samples }.');
    }
    curve(path, curve) {
        if (typeof curve === 'string') {
            const curves = this.document.curves;
            if (!isSpringName(curve) && !(isRecord(curves) && Object.hasOwn(curves, curve)))
                this.fail(path, `Unknown curve "${curve}".`);
            return;
        }
        if (!isRecord(curve))
            return this.fail(path, 'Must be a curve or the name of one.');
        for (const key of Object.keys(curve))
            if (!curveKeys.has(key))
                this.fail(`${path}.${key}`, 'Is not a curve key.');
        const has = (keys) => keys.some((key) => curve[key] !== undefined);
        if (curve.type !== undefined &&
            !['tween', 'spring', 'gravity'].includes(curve.type))
            this.fail(`${path}.type`, 'Must be tween, spring or gravity.');
        const spring = curve.type === 'spring' || has(springOnly);
        if (spring && has(tweenOnly))
            this.fail(path, 'A spring has no ease, times or easeTrack.');
        if (curve.type === 'gravity' && (has(springOnly) || has(tweenOnly)))
            this.fail(path, 'Gravity takes acceleration and restitution only.');
        if (curve.type !== 'gravity' && has(gravityOnly))
            this.fail(path, 'acceleration and restitution need type gravity.');
        const positive = (n) => n > 0;
        const nonnegative = (n) => n >= 0;
        for (const key of ['delay', 'duration'])
            if (curve[key] !== undefined)
                this.amount(`${path}.${key}`, curve[key], nonnegative, 'zero or more');
        for (const key of ['stiffness', 'mass', 'acceleration'])
            if (curve[key] !== undefined)
                this.amount(`${path}.${key}`, curve[key], positive, 'positive');
        if (curve.damping !== undefined)
            this.amount(`${path}.damping`, curve.damping, nonnegative, 'zero or more');
        if (curve.bounce !== undefined)
            this.amount(`${path}.bounce`, curve.bounce, (n) => n >= -1 && n <= 1, 'between -1 and 1');
        if (curve.restitution !== undefined)
            this.amount(`${path}.restitution`, curve.restitution, (n) => n >= 0 && n < 1, 'in [0, 1)');
        if (curve.velocity !== undefined)
            this.amount(`${path}.velocity`, curve.velocity);
        if (curve.repeat !== undefined &&
            curve.repeat !== 'infinite' &&
            !(Number.isInteger(curve.repeat) && curve.repeat >= 0))
            this.fail(`${path}.repeat`, 'Must be a whole number of repeats or "infinite".');
        if (curve.repeatType !== undefined &&
            !['loop', 'reverse'].includes(curve.repeatType))
            this.fail(`${path}.repeatType`, 'Must be loop or reverse.');
        if (Array.isArray(curve.repeatDelay)) {
            if (curve.repeatDelay.length !== 2)
                this.fail(`${path}.repeatDelay`, 'A range is [min, max].');
            curve.repeatDelay.forEach((value, i) => this.amount(`${path}.repeatDelay.${i}`, value, nonnegative, 'zero or more'));
        }
        else if (curve.repeatDelay !== undefined)
            this.amount(`${path}.repeatDelay`, curve.repeatDelay, nonnegative, 'zero or more');
        if (Array.isArray(curve.ease) &&
            !(curve.ease.length === 4 && curve.ease.every(Number.isFinite)))
            curve.ease.forEach((ease, i) => this.easing(`${path}.ease.${i}`, ease));
        else if (curve.ease !== undefined)
            this.easing(`${path}.ease`, curve.ease);
        if (curve.times !== undefined)
            this.times(`${path}.times`, curve.times);
    }
    times(path, times) {
        if (!Array.isArray(times) ||
            times.length < 2 ||
            !times.every((t, i) => Number.isFinite(t) && t >= 0 && t <= 1 && (i === 0 || t >= times[i - 1])))
            this.fail(path, 'Must be at least two ascending offsets between 0 and 1.');
    }
    property(path, property) {
        const platforms = propertyPlatforms(property);
        if (!platforms)
            this.fail(path, `Unknown property "${property}".`);
        else if (this.platform && !platforms.includes(this.platform))
            this.fail(path, `"${property}" does not play on ${this.platform}.`);
    }
    keyframe(path, property, value) {
        if (value === null)
            return;
        if (typeof value === 'string') {
            if (this.platform && this.platform !== 'web' && !colorProperty.test(property))
                this.fail(path, 'Native keyframes take strings for colors only.');
            return;
        }
        this.amount(path, value);
    }
    motion(path, motion) {
        if (!isRecord(motion))
            return this.fail(path, 'Must be a motion description.');
        for (const key of Object.keys(motion))
            if (!motionKeys.has(key))
                this.fail(`${path}.${key}`, 'Is not a motion key.');
        if (!isRecord(motion.keyframes))
            return this.fail(`${path}.keyframes`, 'Must be an object.');
        const properties = Object.keys(motion.keyframes);
        if (!properties.length && motion.path === undefined)
            this.fail(`${path}.keyframes`, 'Needs at least one property or a path.');
        for (const property of properties) {
            const at = `${path}.keyframes.${property}`;
            this.property(at, property);
            const value = motion.keyframes[property];
            if (Array.isArray(value)) {
                if (!value.length)
                    this.fail(at, 'Needs at least one keyframe.');
                value.forEach((frame, i) => this.keyframe(`${at}.${i}`, property, frame));
            }
            else
                this.keyframe(at, property, value);
        }
        if (motion.path !== undefined && typeof motion.path !== 'string')
            this.fail(`${path}.path`, 'Must be an SVG path string.');
        if (motion.orient !== undefined && motion.path === undefined)
            this.fail(`${path}.orient`, 'Needs a path.');
        if (motion.transition !== undefined)
            this.curve(`${path}.transition`, motion.transition);
        if (motion.properties !== undefined) {
            if (!isRecord(motion.properties))
                this.fail(`${path}.properties`, 'Must be an object.');
            else
                for (const [property, curve] of Object.entries(motion.properties)) {
                    if (property !== 'path' && !properties.includes(property))
                        this.fail(`${path}.properties.${property}`, 'Has no keyframes.');
                    this.curve(`${path}.properties.${property}`, curve);
                }
        }
        const stagger = motion.stagger;
        if (isRecord(stagger) && !isParameterRef(stagger)) {
            this.amount(`${path}.stagger.each`, stagger.each, (n) => n >= 0, 'zero or more');
            const from = stagger.from;
            if (from !== undefined &&
                !['first', 'last', 'center'].includes(from) &&
                !Number.isInteger(from))
                this.fail(`${path}.stagger.from`, 'Must be first, last, center or an index.');
        }
        else if (stagger !== undefined)
            this.amount(`${path}.stagger`, stagger, (n) => n >= 0, 'zero or more');
    }
    position(path, at) {
        if (at === undefined || at === '<' || (typeof at === 'number' && Number.isFinite(at)))
            return;
        if (typeof at === 'string' && /^[+-]\d+(\.\d+)?$/.test(at))
            return;
        this.fail(path, 'Must be milliseconds, "<", "+ms" or "-ms".');
    }
    sequence(path, sequence) {
        if (!isRecord(sequence) || !Array.isArray(sequence.steps) || !sequence.steps.length)
            return this.fail(path, 'Needs at least one step.');
        sequence.steps.forEach((step, i) => {
            const at = `${path}.steps.${i}`;
            if (!isRecord(step))
                return this.fail(at, 'Must be a step.');
            this.position(`${at}.at`, step.at);
            if (typeof step.cue === 'string')
                return;
            if (typeof step.target !== 'string')
                this.fail(`${at}.target`, 'Must name a target slot.');
            if (typeof step.motion === 'string') {
                const motions = this.document.motions;
                if (!isRecord(motions) || !Object.hasOwn(motions, step.motion))
                    this.fail(`${at}.motion`, `Unknown motion "${step.motion}".`);
            }
            else
                this.motion(`${at}.motion`, step.motion);
        });
    }
    interaction(path, interaction) {
        if (!isRecord(interaction))
            return this.fail(path, 'Must be an interaction.');
        const inputs = isRecord(interaction.inputs) ? interaction.inputs : {};
        const values = isRecord(interaction.values) ? interaction.values : {};
        if (!isRecord(interaction.inputs) || !Object.keys(inputs).length)
            this.fail(`${path}.inputs`, 'Needs at least one input.');
        for (const name of Object.keys(values))
            if (Object.hasOwn(inputs, name))
                this.fail(`${path}.values.${name}`, 'Shares a name with an input.');
        for (const [name, input] of Object.entries(inputs)) {
            const at = `${path}.inputs.${name}`;
            if (!isRecord(input) || !Object.hasOwn(inputChannels, input.kind))
                this.fail(at, 'Must be a pan, press, pinch, rotate or scroll input.');
            else if (input.kind === 'scroll'
                ? typeof input.source !== 'string'
                : typeof input.target !== 'string')
                this.fail(at, 'Must name its target slot.');
        }
        const reference = (at, ref) => {
            if (typeof ref !== 'string')
                return this.fail(at, 'Must name a value or input channel.');
            if (Object.hasOwn(values, ref))
                return ref;
            const [name, channel] = ref.split('.');
            const input = Object.hasOwn(inputs, name) ? inputs[name] : undefined;
            const channels = isRecord(input)
                ? inputChannels[input.kind]
                : undefined;
            if (!channels?.includes(channel))
                this.fail(at, `Unknown value or input channel "${ref}".`);
        };
        const dependencies = new Map();
        for (const [name, node] of Object.entries(values)) {
            const at = `${path}.values.${name}`;
            const uses = [];
            dependencies.set(name, uses);
            const use = (where, ref) => {
                const value = reference(where, ref);
                if (value)
                    uses.push(value);
            };
            if (!isRecord(node)) {
                this.fail(at, 'Must be a value node.');
                continue;
            }
            if (node.initial !== undefined)
                this.amount(`${at}.initial`, node.initial);
            if (node.kind === 'drag') {
                const input = isRecord(inputs[node.input])
                    ? inputs[node.input]
                    : undefined;
                if (!isRecord(input) ||
                    !['pan', 'pinch', 'rotate'].includes(input.kind)) {
                    this.fail(`${at}.input`, 'Must name a pan, pinch or rotate input.');
                    if (node.axis !== undefined && node.axis !== 'x' && node.axis !== 'y')
                        this.fail(`${at}.axis`, 'Must be x or y.');
                }
                else if (input.kind === 'pan') {
                    if (node.axis !== 'x' && node.axis !== 'y')
                        this.fail(`${at}.axis`, 'Must be x or y.');
                }
                else {
                    if (node.axis !== undefined)
                        this.fail(`${at}.axis`, `A ${input.kind} input has no axis.`);
                    if (node.start === 'pointer')
                        this.fail(`${at}.start`, 'Only a pan can start at the pointer.');
                }
                if (node.start !== undefined &&
                    node.start !== 'value' &&
                    node.start !== 'pointer')
                    this.fail(`${at}.start`, 'Must be value or pointer.');
                if (node.bounds !== undefined) {
                    if (!Array.isArray(node.bounds) || node.bounds.length !== 2)
                        this.fail(`${at}.bounds`, 'Must be [min, max].');
                    else
                        node.bounds.forEach((value, i) => this.amount(`${at}.bounds.${i}`, value));
                }
                if (node.rubberband !== undefined)
                    this.amount(`${at}.rubberband`, node.rubberband, (n) => n >= 0 && n <= 1, 'between 0 and 1');
                if (node.release !== undefined)
                    this.release(`${at}.release`, node.release);
            }
            else if (node.kind === 'spring') {
                use(`${at}.follow`, node.follow);
                this.curve(`${at}.spring`, node.spring);
            }
            else if (node.kind === 'program') {
                if (!Array.isArray(node.inputs) || !node.inputs.length)
                    this.fail(`${at}.inputs`, 'Needs at least one input.');
                else
                    node.inputs.forEach((ref, i) => use(`${at}.inputs.${i}`, ref));
                try {
                    scalarProgram(node.program, Array.isArray(node.inputs) ? node.inputs.length : 0);
                }
                catch (error) {
                    this.fail(`${at}.program`, error.message);
                }
            }
            else
                this.fail(`${at}.kind`, 'Must be drag, spring or program.');
        }
        const visiting = new Set();
        const done = new Set();
        const visit = (name) => {
            if (done.has(name))
                return false;
            if (visiting.has(name))
                return true;
            visiting.add(name);
            const cycle = (dependencies.get(name) ?? []).some(visit);
            visiting.delete(name);
            done.add(name);
            return cycle;
        };
        for (const name of dependencies.keys())
            if (!done.has(name) && visit(name))
                this.fail(`${path}.values.${name}`, 'Depends on itself.');
        if (!Array.isArray(interaction.bindings) || !interaction.bindings.length)
            this.fail(`${path}.bindings`, 'Needs at least one binding.');
        else
            interaction.bindings.forEach((binding, i) => {
                const at = `${path}.bindings.${i}`;
                if (!isRecord(binding))
                    return this.fail(at, 'Must be a binding.');
                if (typeof binding.target !== 'string')
                    this.fail(`${at}.target`, 'Must name a target slot.');
                if (typeof binding.property !== 'string')
                    this.fail(`${at}.property`, 'Must name a property.');
                else
                    this.property(`${at}.property`, binding.property);
                reference(`${at}.value`, binding.value);
                if (binding.map !== undefined)
                    this.mapping(`${at}.map`, binding.map);
            });
        if (interaction.events !== undefined) {
            if (!isRecord(interaction.events))
                return this.fail(`${path}.events`, 'Must be an object.');
            const motions = new Set();
            for (const [name, event] of Object.entries(interaction.events)) {
                const at = `${path}.events.${name}`;
                if (!isRecord(event)) {
                    this.fail(at, 'Must be an event.');
                    continue;
                }
                reference(`${at}.value`, event.value);
                if (event.on !== undefined) {
                    if (event.on !== 'release' && event.on !== 'settle')
                        this.fail(`${at}.on`, 'Must be release or settle.');
                    if (event.crosses !== undefined || event.direction !== undefined)
                        this.fail(at, 'A release or settle event takes no crossing.');
                    const node = values[event.value];
                    if (!isRecord(node) || node.kind !== 'drag')
                        this.fail(`${at}.value`, 'Release and settle events need a drag value.');
                    const key = `${String(event.value)} ${String(event.on)}`;
                    if (motions.has(key))
                        this.fail(at, `"${String(event.value)}" already has a ${String(event.on)} event.`);
                    motions.add(key);
                    continue;
                }
                this.amount(`${at}.crosses`, event.crosses);
                if (event.direction !== undefined &&
                    !['up', 'down', 'any'].includes(event.direction))
                    this.fail(`${at}.direction`, 'Must be up, down or any.');
            }
        }
    }
    release(path, release) {
        if (!isRecord(release))
            return this.fail(path, 'Must be a release rule.');
        if (release.snap !== undefined) {
            if (!Array.isArray(release.snap) || !release.snap.length)
                this.fail(`${path}.snap`, 'Needs at least one stop.');
            else
                release.snap.forEach((stop, i) => this.amount(`${path}.snap.${i}`, stop));
        }
        if (release.friction !== undefined)
            this.amount(`${path}.friction`, release.friction, (n) => n > 0 && n < 1, 'between 0 and 1');
        if (release.spring !== undefined)
            this.curve(`${path}.spring`, release.spring);
        const dismiss = release.dismiss;
        if (dismiss === undefined)
            return;
        if (!isRecord(dismiss) || typeof dismiss.event !== 'string')
            return this.fail(`${path}.dismiss`, 'Needs a target value and an event name.');
        if (Array.isArray(dismiss.to)) {
            if (dismiss.to.length !== 2)
                this.fail(`${path}.dismiss.to`, 'A pair is [smaller, larger].');
            dismiss.to.forEach((value, i) => this.amount(`${path}.dismiss.to.${i}`, value));
        }
        else
            this.amount(`${path}.dismiss.to`, dismiss.to);
        if (dismiss.distance === undefined && dismiss.velocity === undefined)
            this.fail(`${path}.dismiss`, 'Needs a distance, a velocity or both.');
        if (dismiss.distance !== undefined)
            this.amount(`${path}.dismiss.distance`, dismiss.distance, (n) => n > 0, 'positive');
        if (dismiss.velocity !== undefined)
            this.amount(`${path}.dismiss.velocity`, dismiss.velocity, (n) => n > 0, 'positive');
    }
    mapping(path, map) {
        if (!isRecord(map) || !Array.isArray(map.input) || !Array.isArray(map.output))
            return this.fail(path, 'Needs input and output ranges.');
        if (map.input.length < 2 || map.input.length !== map.output.length)
            this.fail(path, 'Input and output need the same length, at least two.');
        map.input.forEach((value, i) => this.amount(`${path}.input.${i}`, value));
        map.output.forEach((value, i) => this.amount(`${path}.output.${i}`, value));
        const input = map.input.filter((value) => typeof value === 'number');
        if (input.length === map.input.length &&
            input.some((value, i) => i > 0 && value <= input[i - 1]))
            this.fail(`${path}.input`, 'Must increase.');
    }
}
/** Every problem in a document, with the path to it; an empty list means it is valid. */
export function validateDocument(document, options = {}) {
    if (!isRecord(document))
        return [{ path: '', message: 'Must be an object.' }];
    const check = new Validation(document, options.platform);
    if (document.version !== descriptionVersion)
        check.fail('version', `Must be ${descriptionVersion}.`);
    const groups = ['parameters', 'curves', 'motions', 'sequences', 'interactions'];
    for (const key of Object.keys(document))
        if (key !== 'version' && !groups.includes(key))
            check.fail(key, 'Is not a document key.');
    for (const group of groups)
        if (document[group] !== undefined && !isRecord(document[group]))
            check.fail(group, 'Must be an object.');
    const entries = (group) => isRecord(document[group])
        ? Object.entries(document[group])
        : [];
    for (const [name, value] of entries('parameters'))
        if (value !== null && !(typeof value === 'number' && Number.isFinite(value)))
            check.fail(`parameters.${name}`, 'Must be a finite default or null.');
    for (const [name, curve] of entries('curves')) {
        if (isSpringName(name))
            check.fail(`curves.${name}`, 'Shadows a built-in spring.');
        if (typeof curve === 'string')
            check.fail(`curves.${name}`, 'Must be a curve, not a reference.');
        else
            check.curve(`curves.${name}`, curve);
    }
    for (const [name, motion] of entries('motions'))
        check.motion(`motions.${name}`, motion);
    for (const [name, sequence] of entries('sequences'))
        check.sequence(`sequences.${name}`, sequence);
    for (const [name, interaction] of entries('interactions'))
        check.interaction(`interactions.${name}`, interaction);
    return check.issues;
}
export function assertDocument(document, options) {
    const issues = validateDocument(document, options);
    if (issues.length)
        throw new TypeError(`Invalid motion description:\n${issues.map((i) => `  ${i.path || '(root)'}: ${i.message}`).join('\n')}`);
}
/** The parameters a description refers to. With none, it is fully known at build time. */
export function parametersOf(value, found = new Set()) {
    if (isParameterRef(value))
        found.add(value.param);
    else if (Array.isArray(value))
        value.forEach((item) => parametersOf(item, found));
    else if (isRecord(value))
        Object.values(value).forEach((item) => parametersOf(item, found));
    return found;
}
/** Replaces every parameter with its number. `parameters` falls back to the document defaults. */
export function resolveParameters(value, parameters, defaults = {}) {
    if (isParameterRef(value)) {
        const base = Object.hasOwn(parameters, value.param)
            ? parameters[value.param]
            : defaults[value.param];
        if (typeof base !== 'number' || !Number.isFinite(base))
            throw new RangeError(process.env.NODE_ENV !== 'production' ? `Parameter "${value.param}" has no value.` : joltErrorCode("JKLW1ME"));
        const scaled = base * (value.scale ?? 1) + (value.offset ?? 0);
        return Math.min(value.max ?? Infinity, Math.max(value.min ?? -Infinity, scaled));
    }
    if (Array.isArray(value))
        return value.map((item) => resolveParameters(item, parameters, defaults));
    if (isRecord(value)) {
        const resolved = {};
        for (const [key, item] of Object.entries(value))
            resolved[key] =
                key === 'parameters' ? item : resolveParameters(item, parameters, defaults);
        return resolved;
    }
    return value;
}
const sampleCount = 64;
export function describeEasing(easing) {
    if (typeof easing !== 'function')
        return easing;
    const name = easingName(easing);
    if (name)
        return name;
    const bezier = bezierOf(easing);
    if (bezier)
        return bezier;
    return {
        samples: Array.from({ length: sampleCount + 1 }, (_, i) => easing(i / sampleCount)),
    };
}
export function easingFromDescription(easing) {
    if (typeof easing === 'string' || Array.isArray(easing))
        return easing;
    const samples = easing.samples;
    const segments = samples.length - 1;
    return ((progress) => {
        if (progress <= 0)
            return samples[0];
        if (progress >= 1)
            return samples[segments];
        const position = progress * segments;
        const index = Math.floor(position);
        const from = samples[index];
        return from + (samples[index + 1] - from) * (position - index);
    });
}
const isCubicBezier = (ease) => Array.isArray(ease) && ease.length === 4 && ease.every((n) => typeof n === 'number');
export function describeTransition(transition) {
    const described = {};
    for (const [key, value] of Object.entries(transition)) {
        if (value === undefined)
            continue;
        if (!curveKeys.has(key))
            throw new TypeError(process.env.NODE_ENV !== 'production' ? `"${key}" is not a transition key.` : joltErrorCode("J5L1D5N"));
        if (key === 'ease')
            described.ease =
                Array.isArray(value) && !isCubicBezier(value)
                    ? value.map((ease) => describeEasing(ease))
                    : describeEasing(value);
        else if (key === 'repeat')
            described.repeat = value === Infinity ? 'infinite' : value;
        else
            described[key] = Array.isArray(value) ? [...value] : value;
    }
    return described;
}
function curveFromDescription(curve, document) {
    if (typeof curve === 'string') {
        if (isSpringName(curve))
            return curve;
        const found = document?.curves?.[curve];
        if (!found)
            throw new RangeError(process.env.NODE_ENV !== 'production' ? `Unknown curve "${curve}".` : joltErrorCode("JPIIP9I"));
        return curveFromDescription(found, document);
    }
    if (parametersOf(curve).size)
        throw new TypeError(process.env.NODE_ENV !== 'production' ? 'Resolve parameters before turning a description into a transition.' : joltErrorCode("J1503R2"));
    const transition = {};
    for (const [key, value] of Object.entries(curve)) {
        if (key === 'ease')
            transition.ease =
                Array.isArray(value) && !isCubicBezier(value)
                    ? value.map((ease) => easingFromDescription(ease))
                    : easingFromDescription(value);
        else if (key === 'repeat')
            transition.repeat = value === 'infinite' ? Infinity : value;
        else
            transition[key] = Array.isArray(value) ? [...value] : value;
    }
    return transition;
}
const motionOptionKeys = ['stagger', 'relative', 'layer', 'haptic'];
/** Splits `animate()` keyframes and options into a description. Throws on callbacks. */
export function describeMotion(keyframes, options) {
    const motion = { keyframes: {} };
    const frames = motion.keyframes;
    for (const [property, value] of Object.entries(keyframes)) {
        if (value === undefined)
            continue;
        if (property === 'path' || property === 'orient') {
            motion[property] = value;
            continue;
        }
        const valid = (frame) => frame === null ||
            typeof frame === 'string' ||
            (typeof frame === 'number' && Number.isFinite(frame));
        if (Array.isArray(value) ? !value.every(valid) : !valid(value))
            throw new TypeError(process.env.NODE_ENV !== 'production' ? `Keyframes for "${property}" must be numbers, strings or null.` : joltErrorCode("JPE7CG1"));
        frames[property] = Array.isArray(value) ? [...value] : value;
    }
    if (typeof options === 'string') {
        motion.transition = options;
        return motion;
    }
    const transition = {};
    const properties = {};
    for (const [key, value] of Object.entries(options ?? {})) {
        if (value === undefined)
            continue;
        if (motionOptionKeys.includes(key))
            motion[key] = value;
        else if (key === 'path' || Object.hasOwn(frames, key))
            properties[key] =
                typeof value === 'string' ? value : describeTransition(value);
        else
            transition[key] = value;
    }
    if (Object.keys(transition).length)
        motion.transition = describeTransition(transition);
    if (Object.keys(properties).length)
        motion.properties = properties;
    return motion;
}
/** The `animate(target, keyframes, options)` arguments a description stands for. */
export function motionArguments(motion, document) {
    if (parametersOf(motion).size)
        throw new TypeError(process.env.NODE_ENV !== 'production' ? 'Resolve parameters before turning a description into arguments.' : joltErrorCode("JY2K1R0"));
    const keyframes = {};
    for (const [property, value] of Object.entries(motion.keyframes))
        keyframes[property] = Array.isArray(value)
            ? [...value]
            : value;
    if (motion.path !== undefined)
        keyframes.path = motion.path;
    if (motion.orient !== undefined)
        keyframes.orient = motion.orient;
    const base = motion.transition === undefined
        ? undefined
        : curveFromDescription(motion.transition, document);
    const extras = motionOptionKeys.filter((key) => motion[key] !== undefined);
    if (typeof base === 'string' && !motion.properties && !extras.length)
        return { keyframes, options: base };
    const options = typeof base === 'string' ? { ...springs[base] } : { ...base };
    for (const [property, curve] of Object.entries(motion.properties ?? {}))
        options[property] = curveFromDescription(curve, document);
    for (const key of extras)
        options[key] = motion[key];
    return Object.keys(options).length ? { keyframes, options } : { keyframes };
}
export function describePreset(name) {
    const preset = presets[name];
    return describeMotion(preset.keyframes, preset.transition);
}
import { errorCode as joltErrorCode } from './error-code.js'
//# sourceMappingURL=description.js.map