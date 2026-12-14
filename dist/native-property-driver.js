import { isAndroid } from '@nativescript/core';
let override;
/** Test injection; not part of the public package entry. */
export function setNativePropertyDriver(driver) {
    override = driver;
}
export function nativePropertyDriver() {
    if (override)
        return override;
    const available = isAndroid
        ? typeof org !== 'undefined' &&
            typeof org.rafaelaugusto.jolt.PropertySink?.scalar === 'function'
        : typeof JoltPropertySink !== 'undefined';
    if (!available)
        throw new Error(process.env.NODE_ENV !== 'production' ? 'Native property adapters require the optional @rafaelaugusto/jolt-native plugin. Install it and rebuild the native app.' : joltErrorCode("J345G5S"));
    return isAndroid ? androidDriver : iosDriver;
}
function array(values) {
    const result = Array.create('double', values.length);
    values.forEach((value, i) => {
        result[i] = value;
    });
    return result;
}
const androidDriver = {
    validate(sink, dimensions) {
        if (!(sink instanceof org.rafaelaugusto.jolt.PropertySink) ||
            sink.getDimensions() !== dimensions ||
            !sink.isCompiled())
            throw new TypeError(process.env.NODE_ENV !== 'production' ? 'Native adapters require a compiled PropertySink with matching dimensions, not a JavaScript setter.' : joltErrorCode("JNH92JX"));
    },
    alive: (sink) => sink.isAlive(),
    read(sink) {
        const values = sink.read();
        return Array.from({ length: values.length }, (_, i) => values[i]);
    },
    write: (sink, values) => sink.write(array(values)),
    dispose: (sink) => sink.dispose(),
    play(sink, track, samples, final, end) {
        const player = new org.rafaelaugusto.jolt.PropertyPlayer(sink, array(track.times), array(samples.flat()), array(final), track.duration, track.delay, Number.isFinite(track.repeat) ? track.repeat : -1, track.reverse, new org.rafaelaugusto.jolt.PropertyPlayer.Listener({ onEnd: end }));
        return {
            control: (time, paused) => player.control(time, paused),
            cancel: () => player.cancel(),
        };
    },
};
const iosDriver = {
    validate(sink, dimensions) {
        if (!(sink instanceof JoltPropertySink) ||
            sink.dimensions !== dimensions ||
            !sink.compiled)
            throw new TypeError(process.env.NODE_ENV !== 'production' ? 'Native adapters require a compiled JoltPropertySink with matching dimensions, not a JavaScript setter.' : joltErrorCode("JS0X01S"));
    },
    alive: (sink) => sink.alive,
    read(sink) {
        const values = sink.read();
        return Array.from({ length: values.count }, (_, i) => values.objectAtIndex(i));
    },
    write: (sink, values) => sink.write(NSArray.arrayWithArray([...values])),
    dispose: (sink) => sink.dispose(),
    play(sink, track, samples, final, end) {
        const player = JoltPropertyPlayer.startSinkTimesValuesFinalValueDurationDelayRepeatReverseCompletion(sink, NSArray.arrayWithArray([...track.times]), NSArray.arrayWithArray(samples.flat()), NSArray.arrayWithArray([...final]), track.duration, track.delay, track.repeat, track.reverse, end);
        return {
            control: (time, paused) => player.controlPaused(time, paused),
            cancel: () => player.cancel(),
        };
    },
};
import { errorCode as joltErrorCode } from './core/error-code.js'
//# sourceMappingURL=native-property-driver.js.map