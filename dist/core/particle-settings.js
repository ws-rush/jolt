export function particleSettings(options, validColor, burst = false) {
    const colors = options.colors ?? ['#ffffff'];
    if (!Array.isArray(colors) ||
        colors.length === 0 ||
        colors.length > 32 ||
        Array.from(colors).some((color) => typeof color !== 'string' || !validColor(color)))
        throw new TypeError(process.env.NODE_ENV !== 'production' ? 'Particles need 1 to 32 valid color strings.' : joltErrorCode("JARS3QG"));
    const shape = options.shape ?? 'circle';
    const source = options.source ?? 'center';
    if (!['circle', 'rectangle', 'ring'].includes(shape))
        throw new TypeError(process.env.NODE_ENV !== 'production' ? 'Unknown particle shape.' : joltErrorCode("JIUFZFM"));
    if (!['center', 'top', 'bottom'].includes(source))
        throw new TypeError(process.env.NODE_ENV !== 'production' ? 'Unknown particle source.' : joltErrorCode("J1WH5T8"));
    const lifetime = particleNumber('lifetime', options.lifetime ?? 3000, 1, 60000);
    const rate = particleNumber('rate', options.rate ?? 20, 0, burst ? 50000 : 10000);
    if (!burst && (rate * lifetime) / 1000 > 10000)
        throw new RangeError(process.env.NODE_ENV !== 'production' ? 'Particle rate × lifetime must not exceed 10000 live particles.' : joltErrorCode("JL3FCFB"));
    const duration = options.duration === undefined
        ? undefined
        : particleNumber('duration', options.duration, 1, 2147483647 - lifetime - 50);
    const fadeOut = options.fadeOut ?? true;
    if (typeof fadeOut !== 'boolean')
        throw new TypeError(process.env.NODE_ENV !== 'production' ? 'Particle fadeOut must be a boolean.' : joltErrorCode("J9YVYPE"));
    return {
        colors: [...colors],
        shape,
        source,
        lifetime,
        rate,
        duration,
        fadeOut,
        size: particleNumber('size', options.size ?? 6, 1, 128),
        velocity: particleNumber('velocity', options.velocity ?? 60, 0, 10000),
        velocityRange: particleNumber('velocityRange', options.velocityRange ?? 0, 0, 10000),
        angle: particleNumber('angle', options.angle ?? -90, -360, 360),
        spread: particleNumber('spread', options.spread ?? 30, 0, 360),
        gravity: particleNumber('gravity', options.gravity ?? 0, -10000, 10000),
        spin: particleNumber('spin', options.spin ?? 0, -3600, 3600),
        spinRange: particleNumber('spinRange', options.spinRange ?? 0, 0, 3600),
    };
}
export function particleNumber(name, value, min, max) {
    if (!Number.isFinite(value) || value < min || value > max)
        throw new RangeError(process.env.NODE_ENV !== 'production' ? `Particle ${name} must be between ${min} and ${max}.` : joltErrorCode("JQ5F0OC"));
    return value;
}
import { errorCode as joltErrorCode } from './error-code.js'
//# sourceMappingURL=particle-settings.js.map