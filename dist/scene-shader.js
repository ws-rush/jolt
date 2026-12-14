/// <reference types="@nativescript/types-ios/lib/ios/objc-x86_64/objc!SceneKit" preserve="true" />
import { nativePropertyTarget, registerNativeProperty, } from './native-property.js';
function runtime() {
    if (typeof JoltSceneShaderProperties === 'undefined')
        throw new Error(process.env.NODE_ENV !== 'production' ? 'Update @rafaelaugusto/jolt-native and rebuild the native app to use SceneKit environment and shader adapters.' : joltErrorCode("J0IDNOF"));
    return JoltSceneShaderProperties;
}
function sink(create) {
    const error = new interop.Reference();
    const result = create(error);
    if (!result)
        throw new Error(error.value?.localizedDescription ??
            'Invalid SceneKit property target or shader schema.');
    return result;
}
/** Scene environment multiplier, nonnegative; leaves the environment/background images untouched. */
export const sceneKitEnvironmentIntensity = registerNativeProperty({
    name: 'jolt.scenekit/environment-intensity',
    units: ['environment illumination multiplier'],
    platforms: ['ios'],
    encode: (value) => [value],
    decode: (values) => values[0],
    validate(value) {
        if (!Number.isFinite(value) || value < 0)
            throw new RangeError(process.env.NODE_ENV !== 'production' ? 'Environment intensity must be finite and nonnegative.' : joltErrorCode("J7RP8WD"));
    },
    interpolate: (a, b, t) => Math.max(0, a + (b - a) * t),
    create: (target) => sink((error) => runtime().environmentError(target, error)),
});
/** Declared Metal shaderModifiers input, initialized by the application before attachment. */
export function sceneKitUniform(target, name, options) {
    if (typeof name !== 'string' ||
        !/^[A-Za-z][A-Za-z0-9_]*$/.test(name) ||
        /^(u_|a_|v_|scn_)/.test(name))
        throw new TypeError(process.env.NODE_ENV !== 'production' ? 'Use a declared custom uniform identifier without a reserved SceneKit prefix or KVC path.' : joltErrorCode("JOM1VHM"));
    if (!options || !['float', 'float2', 'float3', 'float4'].includes(options.type))
        throw new TypeError(process.env.NODE_ENV !== 'production' ? 'Shader uniforms support float, float2, float3 and float4.' : joltErrorCode("JWT7MXE"));
    const count = options.type === 'float' ? 1 : Number(options.type.slice(-1));
    const range = options.range;
    if (!Array.isArray(range) ||
        range.length !== 2 ||
        !range.every((n) => Number.isFinite(n) && Math.abs(n) <= 3.4028234663852886e38) ||
        range[0] >= range[1])
        throw new RangeError(process.env.NODE_ENV !== 'production' ? 'Declare an ordered finite range for the shader components.' : joltErrorCode("JNS7284"));
    if (!Array.isArray(options.units) ||
        options.units.length !== count ||
        options.units.some((unit) => typeof unit !== 'string' || !unit.trim()))
        throw new TypeError(process.env.NODE_ENV !== 'production' ? 'Declare one nonempty unit for each shader component.' : joltErrorCode("JD6K6XD"));
    if (!['spatial', 'appearance'].includes(options.motion))
        throw new TypeError(process.env.NODE_ENV !== 'production' ? 'Declare whether the shader motion is spatial or appearance.' : joltErrorCode("JPU0MON"));
    // Copy the schema: caller mutation cannot change an already attached native sink.
    const [low, high] = range, type = options.type, units = [...options.units];
    const vector = (value) => {
        const values = type === 'float' ? [value] : value;
        if (!Array.isArray(values) ||
            values.length !== count ||
            values.some((n) => typeof n !== 'number' || !Number.isFinite(n) || n < low || n > high))
            throw new RangeError(process.env.NODE_ENV !== 'production' ? `${name} needs ${count} finite component(s) in ${low}..${high}.` : joltErrorCode("JASUPU3"));
        return [...values];
    };
    return nativePropertyTarget(target, {
        name: `jolt.scenekit/uniform-${name}`,
        units,
        platforms: ['ios'],
        spatial: options.motion === 'spatial',
        encode: vector,
        decode: (values) => (type === 'float' ? values[0] : [...values]),
        interpolate(a, b, t) {
            const first = vector(a), last = vector(b);
            const result = first.map((value, i) => Math.max(low, Math.min(high, value + (last[i] - value) * t)));
            return (type === 'float' ? result[0] : result);
        },
        create: (object) => sink((error) => runtime().uniformNameConfigurationError(object, name, JSON.stringify({ type, low, high }), error)),
    });
}
import { errorCode as joltErrorCode } from './core/error-code.js'
//# sourceMappingURL=scene-shader.js.map