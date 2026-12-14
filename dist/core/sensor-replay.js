import { sensorKinds } from './sensor-kinds.js';
export function validateSensorSamples(kind, samples) {
    if (!sensorKinds.includes(kind))
        throw new TypeError(process.env.NODE_ENV !== 'production' ? 'Unknown sensor kind.' : joltErrorCode("JMRSQVL"));
    if (!Array.isArray(samples) || samples.length < 2 || samples.length > 10000)
        throw new RangeError(process.env.NODE_ENV !== 'production' ? 'Use 2–10000 sensor samples.' : joltErrorCode("JMTM2RF"));
    let previous = -1;
    return samples.map((sample) => {
        if (!sample ||
            !Number.isFinite(sample.time) ||
            sample.time <= previous ||
            sample.time > 60000 ||
            sample.time < 0)
            throw new RangeError(process.env.NODE_ENV !== 'production' ? 'Sensor times must increase within 0–60000 milliseconds.' : joltErrorCode("JWI5PI8"));
        previous = sample.time;
        if (!Array.isArray(sample.values) ||
            sample.values.length !== (kind === 'rotation' ? 4 : 3) ||
            sample.values.some((v) => !Number.isFinite(v)))
            throw new TypeError(process.env.NODE_ENV !== 'production' ? 'Invalid canonical sensor sample.' : joltErrorCode("JI3N5VO"));
        if (kind === 'rotation' && Math.hypot(...sample.values) < 1e-8)
            throw new RangeError(process.env.NODE_ENV !== 'production' ? 'A quaternion cannot be zero.' : joltErrorCode("JTORP8O"));
        if (sample.orientation !== undefined &&
            ![0, 90, 180, 270].includes(sample.orientation))
            throw new RangeError(process.env.NODE_ENV !== 'production' ? 'Invalid interface orientation.' : joltErrorCode("JR0VXOH"));
        return {
            time: sample.time,
            values: [...sample.values],
            ...(sample.orientation === undefined ? {} : { orientation: sample.orientation }),
        };
    });
}
import { errorCode as joltErrorCode } from './error-code.js'
//# sourceMappingURL=sensor-replay.js.map