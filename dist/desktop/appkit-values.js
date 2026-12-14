import { createTrack } from '../core/track.js';
import { resolveTransition } from '../core/transition.js';
import { numericMap } from '../core/numeric-map.js';
import { solveSpring, springPhysics } from '../core/spring.js';
import { solveDecay, DEFAULT_FRICTION } from '../core/decay.js';
import { appKitTimeScale, onDisplayFrame, onReducedMotion, reducedMotion, watchWindow, } from './appkit-clock.js';
function derived(source) {
    return {
        ...source,
        to(input, output, options) {
            const map = numericMap(input, output, options);
            return derived({
                get: () => map.sample(source.get()).value,
                getVelocity: () => map.sample(source.get()).slope * source.getVelocity(),
                subscribe: (listener) => source.subscribe((v) => listener(map.sample(v).value)),
            });
        },
    };
}
export function motionValue(initial = 0, options = {}) {
    if (!Number.isFinite(initial))
        throw new RangeError(process.env.NODE_ENV !== 'production' ? 'Motion value must be finite.' : joltErrorCode("JPDM5SF"));
    const listeners = new Set();
    let value = initial, velocity = 0, disposed = false, paused = false, activityHolds = 0, visible = true;
    let releaseClock;
    let active;
    const reduced = () => options.reducedMotion === 'always' ||
        (options.reducedMotion !== 'never' && reducedMotion());
    function emit(next, speed) {
        value = next;
        velocity = speed;
        for (const notify of [...listeners])
            notify(next);
    }
    function release() {
        releaseClock?.();
        releaseClock = undefined;
    }
    function stop(done = false) {
        release();
        const previous = active;
        active = undefined;
        velocity = 0;
        previous?.resolve(done);
    }
    function finish() {
        if (!active)
            return;
        const target = active.target;
        stop(true);
        emit(target, 0);
    }
    function frame() {
        const run = active;
        if (!run)
            return;
        const time = run.elapsed + performance.now() - run.start;
        const raw = run.curve.position(time), next = run.clamp(raw);
        if (time >= run.curve.duration || next !== raw)
            finish();
        else
            emit(next, run.curve.velocity(time));
    }
    function sync() {
        if (!active)
            return;
        if (reduced()) {
            finish();
            return;
        }
        if (paused || activityHolds || !visible) {
            if (releaseClock) {
                active.elapsed += performance.now() - active.start;
                release();
            }
        }
        else if (!releaseClock) {
            active.start = performance.now();
            releaseClock = onDisplayFrame(options.view, frame);
        }
    }
    const unwatch = options.view
        ? watchWindow(options.view, (next) => {
            visible = next;
            sync();
        })
        : undefined;
    const unreduce = onReducedMotion(sync);
    const assertLive = () => {
        if (disposed)
            throw new Error(process.env.NODE_ENV !== 'production' ? 'Motion value was disposed.' : joltErrorCode("J3PDJM0"));
    };
    function start(curve, target, clamp = (x) => x) {
        assertLive();
        stop();
        let resolve;
        const finished = new Promise((r) => {
            resolve = r;
        });
        const run = { curve, target, clamp, resolve, elapsed: 0, start: 0 };
        active = run;
        try {
            if (curve.duration === 0)
                finish();
            else
                sync();
        }
        catch (error) {
            stop();
            throw error;
        }
        return {
            finished,
            stop: () => {
                if (active === run)
                    stop();
            },
        };
    }
    const sample = derived({
        get: () => value,
        getVelocity: () => velocity,
        subscribe(listener) {
            assertLive();
            listeners.add(listener);
            return () => {
                listeners.delete(listener);
            };
        },
    });
    return {
        ...sample,
        set(next) {
            assertLive();
            if (!Number.isFinite(next))
                throw new RangeError(process.env.NODE_ENV !== 'production' ? 'Expected a finite value.' : joltErrorCode("JEYBGYQ"));
            stop();
            emit(next, 0);
        },
        animateTo(next, transition = {}) {
            assertLive();
            if (!Number.isFinite(next) || transition.repeat === Infinity)
                throw new RangeError(process.env.NODE_ENV !== 'production' ? 'Expected a finite value animation.' : joltErrorCode("JB6XB2W"));
            if (active && releaseClock)
                frame();
            const track = createTrack('x', [value, next], resolveTransition(transition, 'x', 2), velocity, { timeScale: appKitTimeScale(), reducedMotion: reduced() });
            return start({ duration: track.end, position: track.valueAt, velocity: track.velocityAt }, track.to);
        },
        springTo(next, config = {}) {
            assertLive();
            const physics = springPhysics(config);
            if (![next, physics.stiffness, physics.damping, physics.mass].every(Number.isFinite) ||
                physics.stiffness <= 0 ||
                physics.damping < 0 ||
                physics.mass <= 0)
                throw new RangeError(process.env.NODE_ENV !== 'production' ? 'Invalid spring target or physics.' : joltErrorCode("JU4TUSW"));
            if (active && releaseClock)
                frame();
            const scale = appKitTimeScale();
            const curve = solveSpring(physics, value, next, velocity / scale, 0.001);
            return start({
                duration: curve.duration / scale,
                position: (t) => curve.position(t * scale),
                velocity: (t) => scale * curve.velocity(t * scale),
            }, next);
        },
        decay(speed, { friction = DEFAULT_FRICTION, bounds = [-Infinity, Infinity], } = {}) {
            assertLive();
            if (!Number.isFinite(speed) ||
                !(friction > 0 && friction < 1) ||
                !(bounds[0] <= value && value <= bounds[1]))
                throw new RangeError(process.env.NODE_ENV !== 'production' ? 'Expected finite velocity, friction in (0,1) and bounds containing the current value.' : joltErrorCode("JQM5F4R"));
            const curve = solveDecay(value, speed, friction, 0.001);
            const clamp = (n) => Math.max(bounds[0], Math.min(bounds[1], n));
            const scale = appKitTimeScale();
            return start({
                duration: curve.duration / scale,
                position: (t) => curve.position(t * scale),
                velocity: (t) => scale * curve.velocity(t * scale),
            }, clamp(curve.to), clamp);
        },
        holdActivity() {
            let held = true;
            activityHolds++;
            sync();
            return () => {
                if (held) {
                    held = false;
                    activityHolds--;
                    sync();
                }
            };
        },
        stop: () => stop(),
        suspend() {
            paused = true;
            sync();
        },
        resume() {
            paused = false;
            sync();
        },
        dispose() {
            if (disposed)
                return;
            disposed = true;
            stop();
            unwatch?.();
            unreduce();
            listeners.clear();
        },
    };
}
export function springValue(source, options = {}) {
    const value = motionValue(source.get(), options);
    const off = source.subscribe((next) => {
        value.springTo(next, options);
    });
    return {
        ...value,
        dispose() {
            off();
            value.dispose();
        },
    };
}
export function bind(owner, bindings) {
    return owner.bind(bindings);
}
import { errorCode as joltErrorCode } from '../core/error-code.js'
//# sourceMappingURL=appkit-values.js.map