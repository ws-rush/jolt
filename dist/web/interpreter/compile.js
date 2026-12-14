import { checkStagger } from '../../core/stagger.js';
import { merged, springs, timingKeys } from './curve.js';
const curveKeys = [
    'type',
    'duration',
    'ease',
    'times',
    'stiffness',
    'damping',
    'mass',
    'bounce',
    'velocity',
    ...timingKeys,
];
const sides = ['Top', 'Right', 'Bottom', 'Left'].map((side) => `border${side}`);
const corners = ['TopLeft', 'TopRight', 'BottomRight', 'BottomLeft'].map((corner) => `border${corner}Radius`);
export const shorthands = {
    scale: ['scaleX', 'scaleY'],
    borderRadius: corners,
    borderColor: sides.map((side) => side + 'Color'),
    borderWidth: sides.map((side) => side + 'Width'),
};
export const supported = /^(x|y|rotate[XY]?|scale[XY]?|opacity|color|backgroundColor|border(Top|Right|Bottom|Left)(Color|Width)|border(Top|Bottom)(Left|Right)Radius)$/;
const engineOnly = /^(path|orient|layer|haptic|easeTrack|acceleration|restitution)$|^shadow|Radius[XY]$/;
export const expand = (property) => shorthands[property] ?? [property];
/** A call that needs the full engine on a runtime that still runs on the core. */
export function needsEngine(feature) {
    throw new TypeError(process.env.NODE_ENV !== 'production' ? `${feature} runs on the full Web engine. Call fullEngine(runtime) from @rafaelaugusto/jolt/web/engine first.` : joltErrorCode("JKJDES7"));
}
const hasCurve = (curve) => Object.keys(curve).some((key) => !timingKeys.includes(key));
function curveOf(transition) {
    if (typeof transition === 'string') {
        const spring = springs[transition];
        if (!spring)
            throw new TypeError(process.env.NODE_ENV !== 'production' ? `Unknown spring "${transition}".` : joltErrorCode("J2I45DQ"));
        return { ...spring };
    }
    if (transition === null || typeof transition !== 'object' || Array.isArray(transition))
        throw new TypeError(process.env.NODE_ENV !== 'production' ? 'Invalid transition.' : joltErrorCode("JNTCSNB"));
    const curve = {};
    for (const [key, value] of Object.entries(transition)) {
        if (value === undefined)
            continue;
        if (engineOnly.test(key) ||
            (key === 'type' && value !== 'tween' && value !== 'spring') ||
            (key === 'repeatDelay' && value !== 0))
            needsEngine(`The ${key === 'type' ? `${value} curve` : `"${key}" option`}`);
        if (!curveKeys.includes(key))
            throw new TypeError(process.env.NODE_ENV !== 'production' ? `Unsupported Web option "${key}".` : joltErrorCode("JO2HZ99"));
        if (key === 'delay' && !(value >= 0))
            throw new RangeError(process.env.NODE_ENV !== 'production' ? `Invalid delay: ${value}.` : joltErrorCode("J68J365"));
        if (key === 'repeat' && !(value >= 0))
            throw new RangeError(process.env.NODE_ENV !== 'production' ? `Invalid repeat: ${value}.` : joltErrorCode("JGEIH2L"));
        if (key === 'duration' && !(value >= 0))
            throw new RangeError(process.env.NODE_ENV !== 'production' ? `Invalid duration: ${value}.` : joltErrorCode("JU8ILDA"));
        curve[key] = key === 'repeat' && value === Infinity ? 'infinite' : value;
    }
    return curve;
}
function split(options) {
    if (options == null || typeof options === 'string')
        return { base: options ? curveOf(options) : {}, overrides: {} };
    if (typeof options !== 'object' || Array.isArray(options))
        throw new TypeError(process.env.NODE_ENV !== 'production' ? 'Animation options must be an object or spring name.' : joltErrorCode("J2SAK12"));
    const base = {};
    const overrides = {};
    for (const [key, value] of Object.entries(options)) {
        if (value === undefined || key === 'stagger' || key === 'relative')
            continue;
        if (supported.test(key) || shorthands[key])
            for (const property of expand(key))
                overrides[property] = curveOf(value);
        else
            Object.assign(base, curveOf({ [key]: value }));
    }
    if (options.relative !== undefined && typeof options.relative !== 'boolean')
        throw new TypeError(process.env.NODE_ENV !== 'production' ? 'relative must be boolean.' : joltErrorCode("JTV6WKB"));
    return { base: base, overrides };
}
/** A Web `animate()` call as a #630 motion description. */
export function compile(animation, options, presets) {
    const preset = typeof animation === 'string' ? presets.get(animation) : undefined;
    if (typeof animation === 'string' && !preset)
        throw new TypeError(process.env.NODE_ENV !== 'production' ? `Unknown or unsupported Web preset "${animation}".` : joltErrorCode("J948SJY"));
    const source = preset?.keyframes ?? animation;
    if (source === null || typeof source !== 'object' || Array.isArray(source))
        throw new TypeError(process.env.NODE_ENV !== 'production' ? 'Expected numeric keyframes.' : joltErrorCode("JZHYWRZ"));
    const own = split(preset?.transition), user = split(options);
    const base = merged(own.base, user.base);
    const keyframes = {};
    for (const [key, value] of Object.entries(source)) {
        if (value === undefined)
            continue;
        if (engineOnly.test(key))
            needsEngine(`The "${key}" property`);
        if (!supported.test(key) && !shorthands[key])
            throw new TypeError(process.env.NODE_ENV !== 'production' ? `Unsupported Web property "${key}".` : joltErrorCode("J791725"));
        const frames = Array.isArray(value) ? value : [value];
        if (!frames.length ||
            frames.some((frame) => frame !== null && !(typeof frame === 'string' ? frame : Number.isFinite(frame))))
            throw new TypeError(process.env.NODE_ENV !== 'production' ? `Invalid keyframes for ${key}.` : joltErrorCode("J0D6ZKI"));
        for (const property of expand(key))
            keyframes[property] = value;
    }
    const stagger = checkStagger(typeof options === 'object' && options.stagger !== undefined
        ? options.stagger
        : preset?.transition?.stagger);
    return {
        keyframes,
        transition: base,
        properties: hasCurve(user.base)
            ? user.overrides
            : { ...own.overrides, ...user.overrides },
        ...(stagger !== undefined && { stagger: stagger }),
        ...((typeof options === 'object' && options.relative !== undefined
            ? options.relative
            : preset?.transition?.relative) && { relative: true }),
    };
}
import { errorCode as joltErrorCode } from '../../core/error-code.js'
//# sourceMappingURL=compile.js.map