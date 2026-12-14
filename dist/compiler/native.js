import { presets } from '../core/presets.js';
import { sampleCurveTable } from '../core/track.js';
import { fitTransition, hasCurve, mergeTransitions, resolveTransition, springs, } from '../core/transition.js';
const viewProperties = new Set([
    'opacity',
    'x',
    'y',
    'scaleX',
    'scaleY',
    'rotate',
    'rotateX',
    'rotateY',
]);
const transitionKeys = new Set([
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
    const found = springs[name];
    if (!found)
        throw new TypeError(`Unknown spring "${name}".`);
    return found;
}
function normalize(options) {
    if (options === undefined)
        return { base: {}, overrides: {} };
    if (typeof options === 'string')
        return { base: spring(options), overrides: {} };
    if (!options || typeof options !== 'object' || Array.isArray(options))
        throw new TypeError('Animation options must be an object or a spring name.');
    const base = {};
    const overrides = {};
    const normalized = { base, overrides };
    for (const [key, value] of Object.entries(options)) {
        if (value === undefined || key === 'stagger' || key === 'haptic')
            continue;
        if (key === 'relative')
            normalized.relative = value;
        else if (key === 'layer')
            normalized.layer = value;
        else if (transitionKeys.has(key))
            base[key] = value;
        else
            overrides[key] = typeof value === 'string' ? spring(value) : value;
    }
    return normalized;
}
/**
 * The trajectories a native `animate()` call samples when it starts from rest at normal
 * speed, as tables the app registers at startup. Calls that depend on the current value,
 * a layer, a path or a color are left to the runtime.
 */
export function nativeCurveTables(call, custom) {
    const { animation, options } = call;
    const user = normalize(options);
    let keyframes;
    let base;
    let overrides;
    let relative = user.relative;
    if (typeof animation === 'string') {
        const preset = (Object.hasOwn(presets, animation)
            ? presets[animation]
            : custom?.get(animation));
        if (!preset || typeof preset.keyframes !== 'object' || !preset.keyframes)
            return [];
        const own = normalize(preset.transition);
        keyframes = preset.keyframes;
        base = mergeTransitions(own.base, user.base);
        overrides = hasCurve(user.base)
            ? user.overrides
            : { ...own.overrides, ...user.overrides };
        relative ??= own.relative;
    }
    else {
        keyframes = animation;
        base = user.base;
        overrides = user.overrides;
    }
    if (relative || user.layer !== undefined)
        return [];
    if ('path' in keyframes || 'orient' in keyframes)
        return [];
    const tables = [];
    for (const [key, value] of Object.entries(keyframes)) {
        if (value === undefined)
            continue;
        const properties = key === 'scale' ? ['scaleX', 'scaleY'] : [key];
        for (const property of properties) {
            if (!viewProperties.has(property))
                continue;
            if (key === 'scale' && keyframes[property] !== undefined)
                continue;
            if (!Array.isArray(value) || value.length < 2)
                continue;
            if (!value.every((frame) => typeof frame === 'number' && Number.isFinite(frame)))
                continue;
            const override = overrides[property] ??
                (property.startsWith('scale') ? overrides.scale : undefined);
            const transition = resolveTransition(fitTransition(override ? mergeTransitions(base, override) : base, value.length), property, value.length);
            const table = sampleCurveTable(property, value, transition, 0, {
                timeScale: 1,
                reducedMotion: false,
            });
            if (table)
                tables.push(table);
        }
    }
    return tables;
}
/** The module a NativeScript build runs at startup to register its sampled curves. */
export function curveTableModule(tables, source = '@rafaelaugusto/jolt/compiled') {
    const unique = new Map(tables.map((table) => [table[0], table]));
    return `import { registerCurveTables } from ${JSON.stringify(source)}\nregisterCurveTables(${JSON.stringify([...unique.values()])})\n`;
}
//# sourceMappingURL=native.js.map