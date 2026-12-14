import { parsePath } from '../core/svg-path.js';
import { resolveHaptic } from '../core/haptic.js';
import { checkStagger, staggerDelay } from '../core/stagger.js';
import { fitTransition, hasCurve, mergeTransitions, resolveTransition, springs, } from '../core/transition.js';
import { properties, } from './types.js';
import { coreProperty, expand, isTransform, keyframeProperties, } from './properties.js';
const allowed = new Set(keyframeProperties);
const timing = new Set([
    'type',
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
    'delay',
    'repeat',
    'repeatType',
    'repeatDelay',
]);
function spring(name) {
    if (!Object.hasOwn(springs, name))
        throw new TypeError(process.env.NODE_ENV !== 'production' ? `Unknown spring "${name}".` : joltErrorCode("J2I45DQ"));
    return { ...springs[name] };
}
function normalize(options) {
    const base = {};
    const overrides = {};
    if (typeof options === 'string')
        return {
            base: spring(options),
            overrides,
            relative: undefined,
            stagger: undefined,
            layer: undefined,
        };
    if (options != null && (typeof options !== 'object' || Array.isArray(options)))
        throw new TypeError(process.env.NODE_ENV !== 'production' ? 'Animation options must be an object or spring name.' : joltErrorCode("J2SAK12"));
    for (const [key, value] of Object.entries(options ?? {})) {
        if (value === undefined)
            continue;
        if (allowed.has(key) || key === 'path') {
            if (typeof value !== 'string' &&
                (value === null || typeof value !== 'object' || Array.isArray(value)))
                throw new TypeError(process.env.NODE_ENV !== 'production' ? `Invalid transition for ${key}.` : joltErrorCode("J70QUL4"));
            overrides[key] = typeof value === 'string' ? spring(value) : value;
        }
        else if (timing.has(key))
            base[key] = value;
        else if (!['relative', 'stagger', 'layer', 'haptic'].includes(key))
            throw new TypeError(process.env.NODE_ENV !== 'production' ? `Unsupported Web option "${key}".` : joltErrorCode("JO2HZ99"));
    }
    if (options?.relative !== undefined && typeof options.relative !== 'boolean')
        throw new TypeError(process.env.NODE_ENV !== 'production' ? 'relative must be boolean.' : joltErrorCode("JTV6WKB"));
    if (options?.layer !== undefined &&
        (typeof options.layer !== 'string' || !options.layer))
        throw new TypeError(process.env.NODE_ENV !== 'production' ? 'A layer needs a nonempty name.' : joltErrorCode("JC7D3H2"));
    if (options?.layer?.startsWith('jolt:press:'))
        throw new TypeError(process.env.NODE_ENV !== 'production' ? 'The jolt:press: layer namespace is reserved for press feedback.' : joltErrorCode("JCVQLU9"));
    return {
        base: base,
        overrides,
        relative: options?.relative,
        stagger: options?.stagger,
        layer: options?.layer,
    };
}
export function prepare(animation, options, presets, count, endless = false) {
    const { stagger, plan } = preparation(animation, options, presets, endless);
    return Array.from({ length: count }, (_, index) => plan(staggerDelay(checkStagger(stagger), index, count)));
}
export function preparation(animation, options, presets, endless) {
    const preset = typeof animation === 'string' ? presets.get(animation) : undefined;
    if (typeof animation === 'string' && !preset)
        throw new TypeError(process.env.NODE_ENV !== 'production' ? `Unknown or unsupported Web preset "${animation}".` : joltErrorCode("J948SJY"));
    const keyframes = preset?.keyframes ?? animation;
    if (keyframes === null || typeof keyframes !== 'object' || Array.isArray(keyframes))
        throw new TypeError(process.env.NODE_ENV !== 'production' ? 'Expected numeric keyframes.' : joltErrorCode("JZHYWRZ"));
    const own = normalize(preset?.transition), user = normalize(options);
    resolveHaptic(typeof options === 'object' ? options.haptic : undefined);
    resolveHaptic(preset?.transition?.haptic);
    const base = mergeTransitions(own.base, user.base);
    const overrides = hasCurve(user.base)
        ? user.overrides
        : { ...own.overrides, ...user.overrides };
    if (keyframes.orient !== undefined && typeof keyframes.orient !== 'boolean')
        throw new TypeError(process.env.NODE_ENV !== 'production' ? 'Path orient must be a boolean.' : joltErrorCode("JHZZ9F8"));
    if (keyframes.orient !== undefined && keyframes.path === undefined)
        throw new TypeError(process.env.NODE_ENV !== 'production' ? 'orient requires a path.' : joltErrorCode("J4229N8"));
    const geometry = keyframes.path === undefined ? undefined : parsePath(keyframes.path);
    if (geometry) {
        if (keyframes.x !== undefined ||
            keyframes.y !== undefined ||
            (keyframes.orient && keyframes.rotate !== undefined))
            throw new TypeError(process.env.NODE_ENV !== 'production' ? 'A path owns x/y and an oriented path also owns rotate.' : joltErrorCode("JSKX4TS"));
        if (overrides.x || overrides.y || (keyframes.orient && overrides.rotate))
            throw new TypeError(process.env.NODE_ENV !== 'production' ? 'Use the path transition to time its coordinates together.' : joltErrorCode("JOUMDP6"));
        if ((user.layer ?? own.layer) !== undefined)
            throw new TypeError(process.env.NODE_ENV !== 'production' ? 'Paths own base coordinates and cannot use a named layer.' : joltErrorCode("J6PXQS1"));
    }
    const pathProperties = geometry
        ? keyframes.orient
            ? ['x', 'y', 'rotate']
            : ['x', 'y']
        : [];
    const expanded = [];
    if (geometry)
        for (const property of pathProperties) {
            const axis = property;
            expanded.push([property, [geometry.at(0)[axis], geometry.at(1)[axis]], property]);
        }
    for (const [key, value] of Object.entries(keyframes)) {
        if (key === 'path' || key === 'orient')
            continue;
        if (value === undefined)
            continue;
        if (!allowed.has(key))
            throw new TypeError(process.env.NODE_ENV !== 'production' ? `Unsupported Web property "${key}".` : joltErrorCode("J791725"));
        if (typeof value !== 'number' && typeof value !== 'string' && !Array.isArray(value))
            throw new TypeError(process.env.NODE_ENV !== 'production' ? `Invalid keyframes for ${key}.` : joltErrorCode("J0D6ZKI"));
        const frames = !Array.isArray(value)
            ? [null, value]
            : [...value];
        if (frames.length === 1)
            frames.unshift(null);
        if (!frames.length ||
            frames.some((v) => v !== null &&
                (typeof v === 'number'
                    ? !Number.isFinite(v)
                    : typeof v !== 'string' || !v.trim())))
            throw new TypeError(process.env.NODE_ENV !== 'production' ? `Invalid keyframes for ${key}.` : joltErrorCode("J0D6ZKI"));
        for (const property of expand(key)) {
            if (key !== property && keyframes[property] !== undefined)
                continue;
            if (key === 'borderRadius' &&
                keyframes[property.slice(0, -1)] !== undefined)
                continue;
            if (isTransform(property) && frames.some((v) => typeof v === 'string'))
                throw new TypeError(process.env.NODE_ENV !== 'production' ? `${property} requires numeric keyframes.` : joltErrorCode("J921YF5"));
            expanded.push([property, frames, key]);
        }
    }
    const seed = Math.random();
    const stagger = user.stagger ?? own.stagger;
    const plan = (offset) => expanded.map(([property, frames, source]) => {
        const path = pathProperties.includes(property) ? geometry : undefined;
        const override = path ? overrides.path : (overrides[property] ?? overrides[source]);
        const config = fitTransition(override ? mergeTransitions(base, override) : base, frames.length);
        const input = config;
        if (Object.keys(input).some((key) => !timing.has(key)))
            throw new TypeError(process.env.NODE_ENV !== 'production' ? 'Unsupported Web transition option.' : joltErrorCode("JA3ZGE8"));
        const transition = resolveTransition(config, path ? 'opacity' : coreProperty(property), frames.length);
        if ((user.layer ?? own.layer) !== undefined && !isTransform(property))
            throw new TypeError(process.env.NODE_ENV !== 'production' ? 'Named layers compose transforms and opacity; paint properties have independent base ownership.' : joltErrorCode("J6JSHCV"));
        transition.delay += offset;
        const repeats = Number.isSafeInteger(transition.repeat) &&
            transition.repeat >= 0 &&
            transition.repeat <= 1000;
        if (!Number.isFinite(transition.delay) ||
            !(repeats || (endless && transition.repeat === Infinity)))
            throw new RangeError(endless
                ? 'Web playback requires a finite delay and 0–1000 integer repeats or Infinity.'
                : 'Web playback requires a finite delay and 0–1000 integer repeats; only animate() repeats endlessly.');
        if (transition.curve.type === 'tween' &&
            !Number.isFinite(transition.curve.duration))
            throw new RangeError(process.env.NODE_ENV !== 'production' ? 'Web playback requires a finite duration.' : joltErrorCode("JP5JW9E"));
        if (transition.seed !== undefined)
            transition.seed = seed;
        return {
            property,
            path,
            source,
            frames: [...frames],
            transition,
            relative: user.relative ?? own.relative ?? false,
            layer: user.layer ?? own.layer,
        };
    });
    return { stagger, plan };
}
import { errorCode as joltErrorCode } from '../core/error-code.js'
//# sourceMappingURL=plan.js.map