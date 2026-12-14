import { createWebRuntime, presets, } from '../public.js';
import { observeConnection } from '../vue/attachment.js';
import { press } from '../entries/press.js';
import { contextOf } from '../context.js';
// Only live DOM bindings acquire a context. Imports and server renders do not.
// Sharing the context lets press compose with animate on the same element.
const contexts = new WeakMap();
/** Copy plain declarative input so in-place user changes are not mistaken for equality. */
function snapshot(value, seen = new Set()) {
    if (!value || typeof value !== 'object')
        return value;
    if (seen.has(value))
        throw new TypeError(process.env.NODE_ENV !== 'production' ? 'Motion definitions cannot contain cycles.' : joltErrorCode("JS3ZBZF"));
    if (!Array.isArray(value) && Object.getPrototypeOf(value) !== Object.prototype)
        throw new TypeError(process.env.NODE_ENV !== 'production' ? 'Motion definitions require plain objects and arrays.' : joltErrorCode("JLR6AJ3"));
    seen.add(value);
    const result = Array.isArray(value)
        ? value.map((item) => snapshot(item, seen))
        : Object.fromEntries(Object.entries(value).map(([k, v]) => [k, snapshot(v, seen)]));
    seen.delete(value);
    return result;
}
function same(a, b) {
    if (Object.is(a, b))
        return true;
    if (!a || !b || typeof a !== 'object' || typeof b !== 'object')
        return false;
    if (Array.isArray(a) !== Array.isArray(b))
        return false;
    const keys = Object.keys(a);
    return (keys.length === Object.keys(b).length &&
        keys.every((key) => Object.hasOwn(b, key) &&
            same(a[key], b[key])));
}
function owner(node, options, change) {
    const document = node?.ownerDocument;
    const view = document?.defaultView;
    if (!view || !(node instanceof view.HTMLElement))
        throw new TypeError(process.env.NODE_ENV !== 'production' ? 'Web motion bindings require a DOM HTMLElement.' : joltErrorCode("J8GKIWS"));
    let entry = contexts.get(document);
    if (!options.runtime) {
        if (!entry) {
            entry = { runtime: createWebRuntime(document), users: 0, targets: new Map() };
            contexts.set(document, entry);
        }
        entry.users++;
        entry.targets.set(node, (entry.targets.get(node) ?? 0) + 1);
    }
    const runtime = options.runtime ?? entry.runtime;
    const scope = runtime.scope();
    let disposed = false;
    const connection = observeConnection(node, (connected) => {
        if (disposed)
            return;
        if (node.ownerDocument !== document) {
            destroy();
            return;
        }
        if (connected)
            scope.resume();
        change(connected);
        if (!connected)
            scope.suspend();
    });
    function destroy() {
        if (disposed)
            return;
        disposed = true;
        connection.dispose();
        try {
            scope.dispose();
        }
        finally {
            if (!options.runtime) {
                const count = entry.targets.get(node) - 1;
                if (count)
                    entry.targets.set(node, count);
                else {
                    entry.targets.delete(node);
                    runtime.release(node);
                }
                if (--entry.users === 0) {
                    contexts.delete(document);
                    runtime.dispose();
                }
            }
        }
    }
    return {
        runtime,
        scope,
        destroy,
        get disposed() {
            return disposed;
        },
    };
}
/** Transactional setup uses existing scope factories. Disconnect tears down and reconnect rebuilds it. */
export function motionBinding(node, initial, options = {}) {
    let setup = initial;
    if (typeof setup !== 'function')
        throw new TypeError(process.env.NODE_ENV !== 'production' ? 'Motion setup must be a function.' : joltErrorCode("J9CPRN5"));
    const binding = owner(node, options, () => { });
    let release;
    function install(next) {
        if (typeof next !== 'function')
            throw new TypeError(process.env.NODE_ENV !== 'production' ? 'Motion setup must be a function.' : joltErrorCode("J9CPRN5"));
        // Scope.use owns transactional setup, resource adoption and reentrant cleanup.
        const nextRelease = binding.scope.use((scope) => next(scope, node, binding.runtime));
        release?.();
        release = nextRelease;
        setup = next;
    }
    try {
        if (!node.isConnected)
            binding.scope.suspend();
        install(setup);
    }
    catch (error) {
        binding.destroy();
        throw error;
    }
    return {
        get disposed() {
            return binding.disposed;
        },
        update(next) {
            if (!binding.disposed && next !== setup)
                install(next);
        },
        destroy: binding.destroy,
    };
}
/** Framework-independent owner; detached nodes retain the latest declaration. */
export function animateBinding(node, initial, options = {}) {
    let value = snapshot(initial), pending = true, manualPause = false;
    let current;
    const binding = owner(node, options, (connected) => {
        if (connected)
            play();
        else {
            manualPause = current?.paused ?? false;
            pending = true;
        }
    });
    function play() {
        if (binding.disposed || !node.isConnected || !pending)
            return current;
        if (value === undefined) {
            binding.scope.reset();
            current = undefined;
        }
        else {
            const [frames, transition] = Array.isArray(value) ? value : [value, undefined];
            const next = binding.scope.animate(node, frames, transition);
            current = next;
            if (manualPause)
                next.pause();
        }
        pending = false;
        return current;
    }
    try {
        play();
    }
    catch (error) {
        binding.destroy();
        throw error;
    }
    return {
        get current() {
            return current;
        },
        get disposed() {
            return binding.disposed;
        },
        update(next, replay = false) {
            if (binding.disposed)
                return;
            const copied = snapshot(next);
            if (!replay && same(value, copied))
                return current;
            const previous = value;
            value = copied;
            pending = true;
            try {
                return play();
            }
            catch (error) {
                value = previous;
                pending = false;
                throw error;
            }
        },
        destroy: binding.destroy,
    };
}
export function pressBinding(node, initial, options = {}) {
    let value = snapshot(initial), current;
    const binding = owner(node, options, (connected) => {
        if (connected) {
            if (!current)
                play();
        }
        else {
            if (current)
                binding.scope.release(current);
            current = undefined;
        }
    });
    function play() {
        if (binding.disposed || !node.isConnected)
            return;
        const [values, settings] = Array.isArray(value) ? value : [value, undefined];
        pressing.set(node, {
            keys: Object.keys(values ?? { scale: 0.96 }).flatMap((key) => (key === 'scale' ? ['scale', 'scaleX', 'scaleY'] : [key])),
            transition: settings?.transition,
        });
        // Validate/create the replacement before releasing working feedback.
        const next = binding.scope.retain(press(binding.runtime, node, values, settings));
        if (current)
            binding.scope.release(current);
        current = next;
    }
    try {
        play();
    }
    catch (error) {
        binding.destroy();
        throw error;
    }
    return {
        get disposed() {
            return binding.disposed;
        },
        update(next) {
            if (binding.disposed)
                return;
            const copied = snapshot(next);
            if (same(value, copied))
                return;
            const previous = value;
            value = copied;
            try {
                play();
            }
            catch (error) {
                value = previous;
                throw error;
            }
        },
        destroy: binding.destroy,
    };
}
const layered = new Set([
    'x',
    'y',
    'rotate',
    'rotateX',
    'rotateY',
    'scale',
    'scaleX',
    'scaleY',
    'opacity',
]);
const pressing = new WeakMap();
let hovers = 0;
/**
 * Values while a mouse or pen hovers the element, as compiled `:hover` CSS applies them.
 * Transforms and opacity go on their own layer, so they combine with entrances; press
 * feedback on the same element takes over the properties it sets while pressed.
 */
export function hoverBinding(node, initial, options = {}) {
    let value = snapshot(initial);
    const setup = () => (scope, element) => {
        if (value === undefined)
            return;
        const [values, transition = 'snappy'] = (Array.isArray(value) ? value : [value]);
        if (!values ||
            typeof values !== 'object' ||
            Array.isArray(values) ||
            !Object.keys(values).length)
            throw new TypeError(process.env.NODE_ENV !== 'production' ? 'Hover requires values.' : joltErrorCode("JGXWQ43"));
        const layer = `jolt:hover:${++hovers}`;
        const own = {}, base = {};
        for (const [key, setting] of Object.entries(values))
            (layered.has(key) && typeof setting === 'number' ? own : base)[key] = setting;
        const view = element.ownerDocument.defaultView;
        const capable = view.matchMedia?.('(hover: hover)');
        const neutral = (keys) => Object.fromEntries(keys.map((key) => [key, key === 'opacity' || key.startsWith('scale') ? 1 : 0]));
        // Like press, hover contributes a private layer. Resolve its player at
        // each event because another feature can attach the engine while hovered.
        const { host, adopt } = contextOf(scope);
        const onLayer = (frames, options) => {
            const play = () => host.engine
                ? host.engine.play(element, frames, options, layer)
                : host.core.play(element, frames, options, 0, layer);
            return adopt ? adopt(play, false) : play();
        };
        let rest;
        let inside = false, down = false;
        const show = (keys, at) => {
            const layer_ = Object.fromEntries(keys.filter((key) => key in own).map((key) => [key, own[key]]));
            if (Object.keys(layer_).length)
                onLayer(layer_, at);
        };
        const enter = (event) => {
            if (inside || event.pointerType === 'touch' || (capable && !capable.matches))
                return;
            inside = true;
            if (Object.keys(base).length) {
                if (!rest) {
                    const style = view.getComputedStyle(element);
                    rest = Object.fromEntries(Object.keys(base).map((key) => [
                        key,
                        style.getPropertyValue(key.replace(/[A-Z]/g, (letter) => '-' + letter.toLowerCase())),
                    ]));
                }
                scope.animate(element, base, transition);
            }
            const pressed = down ? pressing.get(element) : undefined;
            show(Object.keys(own).filter((key) => !pressed?.keys.includes(key)), transition);
        };
        const leave = () => {
            if (!inside)
                return;
            inside = false;
            down = false;
            if (rest)
                scope.animate(element, rest, transition);
            if (Object.keys(own).length)
                onLayer(neutral(Object.keys(own)), transition);
        };
        const press = (event) => {
            const pressed = pressing.get(element);
            if (event.type === 'pointerdown') {
                if (event.button !== 0)
                    return;
                down = true;
                const shared = pressed?.keys.filter((key) => key in own) ?? [];
                if (inside && shared.length)
                    onLayer(neutral(shared), pressed.transition ?? 'snappy');
            }
            else if (down) {
                down = false;
                if (inside && pressed)
                    show(pressed.keys, transition);
            }
        };
        const events = [
            ['pointerenter', enter],
            ['pointerleave', leave],
            ['pointercancel', leave],
            ['pointerdown', press],
            ['pointerup', press],
        ];
        for (const [type, listener] of events)
            element.addEventListener(type, listener);
        return () => {
            for (const [type, listener] of events)
                element.removeEventListener(type, listener);
            if (inside)
                try {
                    if (rest)
                        scope.animate(element, rest, { duration: 0 });
                    if (Object.keys(own).length)
                        onLayer(neutral(Object.keys(own)), { duration: 0 });
                }
                catch { }
        };
    };
    const binding = motionBinding(node, setup(), options);
    return {
        get disposed() {
            return binding.disposed;
        },
        update(next) {
            if (binding.disposed)
                return;
            const copied = snapshot(next);
            if (same(value, copied))
                return;
            const previous = value;
            value = copied;
            try {
                binding.update(setup());
            }
            catch (error) {
                value = previous;
                throw error;
            }
        },
        destroy: binding.destroy,
    };
}
/**
 * In-view motion as compiled CSS plays it. Where view timelines exist, it follows the
 * element from `entry 0%` to `cover 30%`, and scrolling back reverses it. Elsewhere it
 * plays once, in time, when an element that starts off screen scrolls in.
 */
export function inViewBinding(node, initial, options = {}) {
    let value = snapshot(initial);
    const setup = () => (scope, element) => {
        if (value === undefined)
            return;
        const [keyframes, transition] = (Array.isArray(value) ? value : [value]);
        const view = element.ownerDocument.defaultView;
        const Timeline = view
            .ViewTimeline;
        if (Timeline && view.CSS?.supports('animation-timeline: view()')) {
            const timeline = new Timeline({ subject: element });
            const handle = scope.animate(element, keyframes, transition);
            handle.pause();
            let frame = 0;
            const update = () => {
                frame = 0;
                const time = timeline.currentTime;
                const cover = time === null
                    ? 100
                    : typeof time === 'number'
                        ? time
                        : time.value;
                handle.progress = Math.min(1, Math.max(0, cover / 30));
            };
            const schedule = () => {
                if (!frame)
                    frame = view.requestAnimationFrame(update);
            };
            update();
            const document = element.ownerDocument;
            document.addEventListener('scroll', schedule, { capture: true, passive: true });
            view.addEventListener('resize', schedule);
            return () => {
                view.cancelAnimationFrame(frame);
                document.removeEventListener('scroll', schedule, { capture: true });
                view.removeEventListener('resize', schedule);
            };
        }
        if (!view.IntersectionObserver)
            return;
        let held;
        const observer = new view.IntersectionObserver((entries) => {
            const entry = entries[entries.length - 1];
            if (!held) {
                if (entry.isIntersecting) {
                    observer.disconnect();
                    return;
                }
                held = scope.animate(element, keyframes, transition);
                held.pause();
                held.progress = 0;
            }
            else if (entry.isIntersecting) {
                observer.disconnect();
                held.play();
            }
        });
        observer.observe(element);
        return () => observer.disconnect();
    };
    const binding = motionBinding(node, setup(), options);
    return {
        get disposed() {
            return binding.disposed;
        },
        update(next) {
            if (binding.disposed)
                return;
            const copied = snapshot(next);
            if (same(value, copied))
                return;
            const previous = value;
            value = copied;
            try {
                binding.update(setup());
            }
            catch (error) {
                value = previous;
                throw error;
            }
        },
        destroy: binding.destroy,
    };
}
/** Resolve only explicit/built-in recipes: custom registry lookup remains runtime-private. */
export function fromCurrent(value) {
    const [definition, options] = Array.isArray(value) ? value : [value, undefined];
    if (typeof definition === 'string' && !Object.hasOwn(presets, definition))
        throw new TypeError(process.env.NODE_ENV !== 'production' ? 'Interrupted presence presets must be built-in or explicit keyframes.' : joltErrorCode("J0TON9C"));
    const preset = typeof definition === 'string'
        ? presets[definition]
        : undefined;
    const frames = preset?.keyframes ?? definition;
    return [
        Object.fromEntries(Object.entries(frames).map(([key, v]) => [
            key,
            Array.isArray(v) ? [null, ...v.slice(1)] : v,
        ])),
        options ?? preset?.transition,
    ];
}
/** The framework retains/removes its own node; this owner only reports completed exits. */
export function presenceBinding(node, initial, onExit, options = {}) {
    let present = initial, enter = snapshot(options.enter ?? 'fadeIn'), leave = snapshot(options.leave ?? 'fadeOut');
    let pending = true, entered = false, epoch = 0, exiting = false;
    let restore;
    const binding = owner(node, options, (connected) => {
        if (connected)
            run();
        else {
            epoch++;
            pending = true;
        }
    });
    function accessibility() {
        if (!present && !exiting) {
            const hidden = node.getAttribute('aria-hidden'), inert = node.inert;
            node.setAttribute('aria-hidden', 'true');
            node.inert = true;
            restore = () => {
                if (hidden === null)
                    node.removeAttribute('aria-hidden');
                else
                    node.setAttribute('aria-hidden', hidden);
                node.inert = inert;
            };
            exiting = true;
        }
        else if (present && exiting) {
            restore?.();
            restore = undefined;
            exiting = false;
        }
    }
    function run() {
        if (binding.disposed || !node.isConnected || !pending)
            return;
        const value = present ? enter : leave;
        const input = entered || !present ? fromCurrent(value) : value;
        const [definition, transition] = Array.isArray(input) ? input : [input, undefined];
        const animation = binding.scope.animate(node, definition, transition);
        const generation = ++epoch;
        pending = false;
        entered = true;
        accessibility();
        if (!present)
            void animation.finished.then((completed) => {
                if (completed && !binding.disposed && generation === epoch && !present)
                    onExit();
            });
    }
    try {
        run();
    }
    catch (error) {
        binding.destroy();
        throw error;
    }
    return {
        get disposed() {
            return binding.disposed;
        },
        update(next, settings = options) {
            if (binding.disposed)
                return;
            const nextEnter = snapshot(settings.enter ?? 'fadeIn'), nextLeave = snapshot(settings.leave ?? 'fadeOut');
            if (next === present && same(enter, nextEnter) && same(leave, nextLeave))
                return;
            const previous = { present, enter, leave };
            present = next;
            enter = nextEnter;
            leave = nextLeave;
            pending = true;
            try {
                run();
            }
            catch (error) {
                ;
                ({ present, enter, leave } = previous);
                pending = false;
                throw error;
            }
        },
        destroy() {
            epoch++;
            restore?.();
            restore = undefined;
            binding.destroy();
        },
    };
}
import { errorCode as joltErrorCode } from '../../core/error-code.js'
//# sourceMappingURL=binding.js.map