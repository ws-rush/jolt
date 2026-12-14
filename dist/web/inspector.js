import { createAdapterInspector } from '../core/adapter-inspection.js';
import { playbackSource } from '../core/playback.js';
import { inspectorSpring } from '../core/inspector-spring.js';
import { inspectorPlot, validatePlotSample, } from '../core/inspection-plot.js';
import { diagnostics as webDiagnostics } from './entries/diagnostics.js';
export { inspectorPlot } from '../core/inspection-plot.js';
export { inspectorSpring } from '../core/inspector-spring.js';
export function springCode(options) {
    const target = options.target ?? 'card';
    if (!/^[A-Za-z_$][\w$]*$/.test(target) || !Number.isFinite(options.to))
        throw new TypeError(process.env.NODE_ENV !== 'production' ? 'Use a target identifier and finite translation.' : joltErrorCode("JDRHVU8"));
    return `runtime.animate(${target}, { x: ${options.to} }, ${JSON.stringify({ ...inspectorSpring(options.spring), velocity: 0 }, null, 2)})\n`;
}
/** Opt-in pull-only tools. The application keeps ownership of watched targets and animations. */
export function createMotionInspector(document, runtime, options) {
    if (options.development !== true)
        throw new TypeError(process.env.NODE_ENV !== 'production' ? 'Motion inspection requires development: true.' : joltErrorCode("JU52NWW"));
    const adapters = createAdapterInspector({
        development: true,
        capacity: options.capacity,
        now: () => document.defaultView.performance.now(),
    });
    const diagnostics = options.diagnostics ??
        webDiagnostics(runtime, { development: true, maxEvents: options.capacity });
    const surfaces = new Map();
    const animations = new Map();
    const capacity = options.capacity ?? 256;
    const history = [];
    let disposed = false;
    const validID = (id) => {
        if (disposed)
            throw new Error(process.env.NODE_ENV !== 'production' ? 'Web inspector is disposed.' : joltErrorCode("JEKLPW7"));
        if (!/^[A-Za-z][\w.-]{0,63}$/.test(id) || surfaces.has(id) || animations.has(id))
            throw new TypeError(process.env.NODE_ENV !== 'production' ? 'Use a unique non-personal ASCII inspector ID.' : joltErrorCode("J2VOQSF"));
        if (surfaces.size + animations.size >= 128)
            throw new RangeError(process.env.NODE_ENV !== 'production' ? 'Inspect at most 128 explicit resources.' : joltErrorCode("JVUSXIZ"));
    };
    return {
        adapters,
        /** Explicit pull sampling; no timer, animation-frame loop or inferred GPU observation. */
        sample(id, property, expected, event) {
            if (disposed)
                throw new Error(process.env.NODE_ENV !== 'production' ? 'Web inspector is disposed.' : joltErrorCode("JEKLPW7"));
            if (!surfaces.has(id))
                throw new TypeError(process.env.NODE_ENV !== 'production' ? 'Watch a target before sampling.' : joltErrorCode("JI8AOCA"));
            if (!['x', 'y', 'opacity'].includes(property))
                throw new TypeError(process.env.NODE_ENV !== 'production' ? 'Sample x, y or opacity.' : joltErrorCode("JKK0ZJC"));
            const at = document.defaultView.performance.now();
            validatePlotSample({ at, expected, observed: null, event });
            const target = surfaces.get(id)?.deref();
            let observed = null;
            if (target?.isConnected && target.ownerDocument === document) {
                const style = document.defaultView.getComputedStyle(target);
                if (property === 'opacity')
                    observed = Number(style.opacity);
                else {
                    const matrix = new document.defaultView.DOMMatrixReadOnly(style.transform === 'none' ? undefined : style.transform);
                    if (matrix.is2D)
                        observed = property === 'x' ? matrix.m41 : matrix.m42;
                }
                if (!Number.isFinite(observed))
                    observed = null;
            }
            const sample = {
                id,
                property,
                at,
                expected,
                observed,
                source: observed === null ? 'unavailable' : 'computed-style',
                ...(event ? { event } : {}),
            };
            history.push(sample);
            if (history.length > capacity)
                history.shift();
            return { ...sample };
        },
        samples(id, property) {
            if (disposed)
                throw new Error(process.env.NODE_ENV !== 'production' ? 'Web inspector is disposed.' : joltErrorCode("JEKLPW7"));
            return history
                .filter((s) => s.id === id && s.property === property)
                .map((s) => ({ ...s }));
        },
        plot(id, property) {
            if (disposed)
                throw new Error(process.env.NODE_ENV !== 'production' ? 'Web inspector is disposed.' : joltErrorCode("JEKLPW7"));
            return inspectorPlot(history.filter((s) => s.id === id && s.property === property));
        },
        clearSamples() {
            if (disposed)
                throw new Error(process.env.NODE_ENV !== 'production' ? 'Web inspector is disposed.' : joltErrorCode("JEKLPW7"));
            history.length = 0;
        },
        watch(target, id) {
            validID(id);
            if (!target?.isConnected || target.ownerDocument !== document)
                throw new TypeError(process.env.NODE_ENV !== 'production' ? 'Watch a mounted surface in this runtime document.' : joltErrorCode("J146QM0"));
            for (let i = history.length - 1; i >= 0; i--)
                if (history[i].id === id)
                    history.splice(i, 1);
            const ref = new WeakRef(target);
            surfaces.set(id, ref);
            return () => {
                if (surfaces.get(id) === ref)
                    surfaces.delete(id);
            };
        },
        track(animation, id) {
            validID(id);
            playbackSource(animation);
            const ref = new WeakRef(animation);
            animations.set(id, ref);
            return () => {
                if (animations.get(id) === ref)
                    animations.delete(id);
            };
        },
        control(id, command, progress) {
            if (disposed)
                throw new Error(process.env.NODE_ENV !== 'production' ? 'Web inspector is disposed.' : joltErrorCode("JEKLPW7"));
            const animation = animations.get(id)?.deref();
            if (!animation)
                throw new TypeError(process.env.NODE_ENV !== 'production' ? 'Track an application-owned playback before editing it.' : joltErrorCode("JKJV3E8"));
            if (command === 'seek') {
                if (!Number.isFinite(progress) || progress < 0 || progress > 1)
                    throw new RangeError(process.env.NODE_ENV !== 'production' ? 'Seek progress is 0–1.' : joltErrorCode("J9DMG3Y"));
                animation.progress = progress;
            }
            else if (command === 'pause' || command === 'play' || command === 'stop')
                animation[command]();
            else
                throw new TypeError(process.env.NODE_ENV !== 'production' ? 'Unsupported inspector command.' : joltErrorCode("JCGHKXU"));
        },
        /** Only the application callback can replace its animation. No hidden preview owner. */
        tune(spring, apply) {
            if (disposed)
                throw new Error(process.env.NODE_ENV !== 'production' ? 'Web inspector is disposed.' : joltErrorCode("JEKLPW7"));
            const settings = inspectorSpring(spring);
            apply({ ...settings });
            return settings;
        },
        read() {
            if (disposed)
                throw new Error(process.env.NODE_ENV !== 'production' ? 'Web inspector is disposed.' : joltErrorCode("JEKLPW7"));
            const targets = [];
            for (const [id, ref] of surfaces) {
                const target = ref.deref();
                if (!target || target.ownerDocument !== document) {
                    surfaces.delete(id);
                    continue;
                }
                if (!target.isConnected)
                    continue;
                const style = document.defaultView.getComputedStyle(target);
                targets.push({
                    id,
                    target: diagnostics.identify(target),
                    transform: style.transform,
                    opacity: Number(style.opacity),
                });
            }
            const playback = [];
            for (const [id, ref] of animations) {
                const animation = ref.deref();
                if (!animation) {
                    animations.delete(id);
                    continue;
                }
                const state = playbackSource(animation).read();
                if (state.settled) {
                    animations.delete(id);
                    continue;
                }
                playback.push({
                    id,
                    owner: diagnostics.identify(animation),
                    time: state.time,
                    duration: state.duration,
                    paused: state.paused,
                    completed: state.completed,
                });
            }
            return {
                version: 1,
                targets,
                playback,
                diagnostics: diagnostics.snapshot(),
                adapters: adapters.read(),
            };
        },
        dispose() {
            if (disposed)
                return;
            disposed = true;
            surfaces.clear();
            animations.clear();
            history.length = 0;
            adapters.dispose();
            if (!options.diagnostics)
                diagnostics.dispose();
        },
    };
}
import { errorCode as joltErrorCode } from '../core/error-code.js'
//# sourceMappingURL=inspector.js.map