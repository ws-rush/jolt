import { isAndroid, Trace } from '@nativescript/core';
import { nativeBackSessions } from './presentation.js';
import { onReducedMotion, reducedMotion, timeScale } from '../config.js';
import { springPhysics } from '../spring.js';
import { springs } from '../transition.js';
const owners = new WeakMap();
/** Animate a dedicated surface with Android's system back gesture. Create after the view is attached. */
export function predictiveBack(view, values, options) {
    if (!options || typeof options.commit !== 'function')
        throw new TypeError(process.env.NODE_ENV !== 'production' ? 'predictiveBack requires a commit callback.' : joltErrorCode("JAMOP34"));
    if (!values || typeof values !== 'object' || !Object.keys(values).length)
        throw new TypeError(process.env.NODE_ENV !== 'production' ? 'predictiveBack requires at least one transform or opacity pair.' : joltErrorCode("JB2ZXRR"));
    const parsed = {};
    for (const [key, pair] of Object.entries(values)) {
        if (!['x', 'y', 'scale', 'scaleX', 'scaleY', 'opacity', 'rotate'].includes(key))
            throw new TypeError(process.env.NODE_ENV !== 'production' ? `Unsupported predictive back property: ${key}.` : joltErrorCode("JX393O7"));
        const neutral = key.startsWith('scale') || key === 'opacity' ? 1 : 0;
        if (!Array.isArray(pair) ||
            pair.length !== 2 ||
            pair.some((v) => typeof v !== 'number' || !Number.isFinite(v)) ||
            pair[0] !== neutral)
            throw new RangeError(process.env.NODE_ENV !== 'production' ? `${key} requires two finite values starting at ${neutral}.` : joltErrorCode("JOKHMDT"));
        if ((key.startsWith('scale') && pair[1] <= 0) ||
            (key === 'opacity' && (pair[1] < 0 || pair[1] > 1)))
            throw new RangeError(process.env.NODE_ENV !== 'production' ? `Invalid ${key} endpoint.` : joltErrorCode("JR59BZ3"));
        parsed[key] = [pair[0], pair[1]];
    }
    if (parsed.scale && (parsed.scaleX || parsed.scaleY))
        throw new TypeError(process.env.NODE_ENV !== 'production' ? 'Use scale or scaleX/scaleY, not both.' : joltErrorCode("JESGB1H"));
    for (const key of ['enabled', 'mirrorX'])
        if (options[key] !== undefined && typeof options[key] !== 'boolean')
            throw new TypeError(process.env.NODE_ENV !== 'production' ? `${key} must be boolean.` : joltErrorCode("JN51BF3"));
    const timeout = options.commitTimeout ?? 5000;
    if (!Number.isFinite(timeout) || timeout < 1 || timeout > 10000)
        throw new RangeError(process.env.NODE_ENV !== 'production' ? 'commitTimeout must be between 1 and 10000 ms.' : joltErrorCode("JVHTUE2"));
    const input = typeof options.spring === 'string'
        ? Object.hasOwn(springs, options.spring)
            ? springs[options.spring]
            : undefined
        : options.spring;
    if (options.spring !== undefined && !input)
        throw new TypeError(process.env.NODE_ENV !== 'production' ? 'Unknown predictive back spring.' : joltErrorCode("J1JF4SO"));
    if (input !== undefined && (typeof input !== 'object' || Array.isArray(input)))
        throw new TypeError(process.env.NODE_ENV !== 'production' ? 'spring must be a named spring or a physics object.' : joltErrorCode("JGT05LR"));
    for (const [key, value] of Object.entries(input ?? {})) {
        if (!['type', 'duration', 'bounce', 'stiffness', 'damping', 'mass'].includes(key))
            throw new TypeError(process.env.NODE_ENV !== 'production' ? `Unsupported spring option: ${key}.` : joltErrorCode("J3V8V1O"));
        if (key === 'type') {
            if (value !== 'spring')
                throw new TypeError(process.env.NODE_ENV !== 'production' ? 'A spring is required.' : joltErrorCode("JGO00QY"));
            continue;
        }
        if (typeof value !== 'number' || !Number.isFinite(value))
            throw new RangeError(process.env.NODE_ENV !== 'production' ? `${key} must be finite.` : joltErrorCode("JVGNT38"));
        if (['duration', 'stiffness', 'mass'].includes(key) && value <= 0)
            throw new RangeError(process.env.NODE_ENV !== 'production' ? `${key} must be positive.` : joltErrorCode("JF4GAJC"));
        if (key === 'damping' && value < 0)
            throw new RangeError(process.env.NODE_ENV !== 'production' ? 'damping must be nonnegative.' : joltErrorCode("J3NSY0F"));
    }
    const physics = springPhysics(input ?? springs.smooth);
    if (Object.values(physics).some((v) => !Number.isFinite(v)))
        throw new RangeError(process.env.NODE_ENV !== 'production' ? 'Spring physics must be finite.' : joltErrorCode("J6FIEB4"));
    if (owners.has(view))
        throw new Error(process.env.NODE_ENV !== 'production' ? 'This view already has a predictive back owner. Dispose it before rebinding.' : joltErrorCode("JCE4V4F"));
    let native;
    let supported = false, enabled = options.enabled ?? true;
    let state = 'idle', edge;
    let reason;
    let generation = 0, timer;
    let offMotion;
    const emit = (next, extra = {}) => {
        state = next;
        try {
            options.onState?.({ state, ...(edge ? { edge } : {}), ...extra });
        }
        catch (error) {
            Trace.write(`Predictive back observer failed: ${String(error)}`, 'Jolt', Trace.messageType.error);
        }
    };
    const clear = () => {
        if (timer !== undefined)
            clearTimeout(timer);
        timer = undefined;
    };
    const finishCommit = (token, accepted, why) => {
        if (token !== generation || state !== 'committing')
            return;
        generation++;
        clear();
        reason = why;
        if (native)
            native.completeCommit(accepted);
        else {
            emit('idle', {
                outcome: accepted ? 'completed' : 'cancelled',
                ...(why ? { reason: why } : {}),
            });
            if (accepted)
                control.dispose();
        }
    };
    const commit = () => {
        const token = ++generation;
        emit('committing');
        if (state !== 'committing')
            return;
        timer = setTimeout(() => finishCommit(token, false, 'timeout'), timeout);
        try {
            Promise.resolve(options.commit({ animated: false })).then((result) => finishCommit(token, result !== false, result === false ? 'rejected' : undefined), () => finishCommit(token, false, 'error'));
        }
        catch {
            finishCommit(token, false, 'error');
        }
    };
    const cleanup = () => {
        if (state === 'disposed')
            return;
        generation++;
        clear();
        offMotion?.();
        offMotion = undefined;
        view.off('unloaded', unload);
        if (owners.get(view) === control)
            owners.delete(view);
        native = undefined;
        nativeBackSessions.delete(control);
        emit('disposed');
    };
    const unload = () => {
        if (state !== 'committing')
            control.dispose();
    };
    const control = {
        get supported() {
            return supported;
        },
        get state() {
            return state;
        },
        get progress() {
            return native?.getProgress() ?? 0;
        },
        get enabled() {
            return enabled;
        },
        set enabled(value) {
            if (typeof value !== 'boolean')
                throw new TypeError(process.env.NODE_ENV !== 'production' ? 'enabled must be boolean.' : joltErrorCode("JDFKQ5Y"));
            if (state === 'disposed')
                return;
            enabled = value;
            native?.setInputEnabled(value);
        },
        back() {
            if (!enabled ||
                state === 'disposed' ||
                state === 'committing' ||
                state === 'finishing')
                return;
            if (native)
                native.handleOnBackPressed();
            else
                commit();
        },
        cancel() {
            native?.cancel();
        },
        dispose() {
            native?.dispose();
            cleanup();
        },
    };
    if (isAndroid &&
        typeof org !== 'undefined' &&
        org.rafaelaugusto?.jolt?.PredictiveBackSession) {
        const Native = org.rafaelaugusto.jolt.PredictiveBackSession;
        native =
            Native.attach(view.nativeViewProtected, JSON.stringify({
                values: parsed,
                ...physics,
                mirrorX: options.mirrorX ?? true,
                enabled,
                reduced: reducedMotion(),
                timeScale: timeScale(),
            }), new Native.Listener({
                onState(code, progress, velocity, side) {
                    if (state === 'disposed')
                        return;
                    edge = side === 0 ? 'left' : side === 1 ? 'right' : undefined;
                    if (code === 1) {
                        reason = undefined;
                        emit('tracking');
                    }
                    else if (code === 2 || code === 3)
                        emit(code === 2 ? 'cancelling' : 'finishing', {
                            release: { progress, velocity },
                        });
                    else if (code === 4)
                        commit();
                    else if (code === 5) {
                        emit('idle', { outcome: 'cancelled', ...(reason ? { reason } : {}) });
                        reason = undefined;
                    }
                    else if (code === 6)
                        emit('idle', { outcome: 'completed' });
                    else if (code === 7)
                        cleanup();
                },
            })) ?? undefined;
        supported = !!native;
        if (native)
            nativeBackSessions.set(control, native);
    }
    owners.set(view, control);
    view.on('unloaded', unload);
    if (native)
        offMotion = onReducedMotion((reduced) => native?.setMotion(reduced, timeScale()));
    return control;
}
import { errorCode as joltErrorCode } from '../core/error-code.js'
//# sourceMappingURL=index.js.map