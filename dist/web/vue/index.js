import { defineComponent, h, onBeforeUpdate, getCurrentInstance, getCurrentScope, onMounted, onActivated, onDeactivated, onScopeDispose, shallowRef, readonly, watch, } from 'vue';
import { createWebRuntime, springs, } from '../public.js';
import { observeConnection } from './attachment.js';
import { animateLayout } from '../entries/layout.js';
import { shape } from '../entries/shapes.js';
export { createViewportEnterDirective } from './viewport-directive.js';
/** Experimental DOM-ref adapter. Call synchronously inside a Vue setup scope. */
export function useWebMotion(target, options = {}) {
    if (!getCurrentScope())
        throw new Error(process.env.NODE_ENV !== 'production' ? 'useWebMotion requires a Vue setup scope.' : joltErrorCode("J9MO624"));
    const contexts = new Map();
    const scopes = new Map();
    const handles = new Map();
    const setups = new Map();
    const instance = getCurrentInstance();
    let mounted = !instance, active = true;
    const entered = new WeakSet();
    const operations = new Map();
    let pending;
    let disposed = false;
    let settings = {
        timeScale: options.timeScale,
        reducedMotion: options.reducedMotion,
        maxKeyframes: options.maxKeyframes,
    };
    function element(value, connected = true) {
        const view = value?.ownerDocument.defaultView;
        if (disposed)
            throw new Error(process.env.NODE_ENV !== 'production' ? 'Web motion scope has been disposed.' : joltErrorCode("J1X7YHM"));
        if (!view ||
            !(value instanceof view.HTMLElement) ||
            (connected && !value.isConnected))
            throw new TypeError(process.env.NODE_ENV !== 'production' ? 'Web motion needs a mounted HTMLElement ref.' : joltErrorCode("JIP0P71"));
        return value;
    }
    function context(el) {
        if (options.runtime)
            return options.runtime;
        let runtime = contexts.get(el.ownerDocument);
        if (!runtime) {
            runtime = createWebRuntime(el.ownerDocument, settings);
            contexts.set(el.ownerDocument, runtime);
        }
        return runtime;
    }
    function owned(el) {
        let scope = scopes.get(el);
        if (!scope) {
            scope = context(el).scope();
            scopes.set(el, scope);
        }
        return scope;
    }
    function remember(el, handle) {
        let set = handles.get(el);
        if (!set)
            handles.set(el, (set = new Set()));
        set.add(handle);
        void handle.finished.then(() => {
            set.delete(handle);
            if (!set.size && handles.get(el) === set)
                handles.delete(el);
        });
        return handle;
    }
    function clearSetups(keep, suspension = false) {
        const errors = [];
        for (const record of setups.values()) {
            if (keep && record.target === keep)
                continue;
            if (suspension && record.retained) {
                try {
                    record.scope?.suspend();
                }
                catch (error) {
                    errors.push(error);
                }
                continue;
            }
            const scope = record.scope;
            record.scope = undefined;
            record.target = undefined;
            try {
                scope?.dispose();
            }
            catch (error) {
                errors.push(error);
            }
        }
        if (errors.length)
            throw new AggregateError(errors, 'Vue Web motion cleanup failed.');
    }
    function startSetups() {
        if (disposed || !mounted || !active || !target.value || !setups.size)
            return;
        const el = element(target.value, false);
        if (!el.isConnected) {
            if (pending?.element !== el) {
                pending?.dispose();
                pending = {
                    element: el,
                    ...observeConnection(el, (connected) => {
                        if (connected)
                            startSetups();
                    }),
                };
            }
            return;
        }
        pending?.dispose();
        pending = undefined;
        for (const [setup, record] of setups) {
            if (record.scope?.disposed)
                record.scope = undefined;
            if (record.scope) {
                if (record.retained)
                    record.scope.resume();
                continue;
            }
            // Register the owner before user code, including reentrant unmount.
            const scope = context(el).scope();
            record.scope = scope;
            record.target = el;
            try {
                const resource = setup(scope, el, context(el));
                if (resource !== undefined) {
                    if (typeof resource.then === 'function')
                        throw new TypeError(process.env.NODE_ENV !== 'production' ? 'Vue Web motion setup must be synchronous.' : joltErrorCode("JGPRRW3"));
                    if (!scope.disposed) {
                        if (record.retained)
                            scope.retain(resource);
                        else
                            scope.add(resource);
                    }
                    else if (typeof resource === 'function')
                        resource();
                    else if ('dispose' in resource)
                        resource.dispose();
                    else
                        resource.stop();
                }
            }
            catch (error) {
                record.scope = undefined;
                record.target = undefined;
                scope.dispose();
                throw error;
            }
        }
    }
    function cancel(el, phase) {
        const operation = operations.get(el);
        if (!operation || (phase && operation.phase !== phase))
            return;
        operations.delete(el);
        operation.attachment?.dispose();
        operation.animation?.stop();
    }
    function release(el) {
        cancel(el);
        scopes.get(el)?.dispose();
        scopes.delete(el);
        handles.delete(el);
        if (!options.runtime)
            contexts.get(el.ownerDocument)?.release(el);
    }
    function run(value, phase, done) {
        const el = element(value, false);
        cancel(el);
        const operation = { phase };
        operations.set(el, operation);
        const finish = () => {
            // Identity is the generation: an older promise cannot finish a newer leave.
            if (disposed || operations.get(el) !== operation)
                return;
            operations.delete(el);
            operation.attachment?.dispose();
            done();
            if (phase === 'leave' && target.value !== el)
                release(el);
        };
        const start = () => {
            try {
                const runtime = owned(el);
                if (phase === 'enter' && !entered.has(el)) {
                    entered.add(el);
                    if (options.initial)
                        runtime.set(el, options.initial);
                }
                const recipe = options[phase];
                if (!recipe) {
                    finish();
                    return;
                }
                const animation = remember(el, runtime.animate(el, recipe.keyframes, recipe.transition));
                operation.animation = animation;
                if (!Number.isFinite(animation.duration)) {
                    animation.stop();
                    throw new RangeError(process.env.NODE_ENV !== 'production' ? 'Vue enter/leave recipes must have finite duration.' : joltErrorCode("J3HMF9C"));
                }
                void animation.finished.then(finish);
            }
            catch (error) {
                finish();
                throw error;
            }
        };
        if (el.isConnected)
            start();
        else if (phase === 'leave')
            finish();
        else
            operation.attachment = observeConnection(el, (connected) => {
                if (!connected || disposed || operations.get(el) !== operation)
                    return;
                operation.attachment?.dispose();
                operation.attachment = undefined;
                start();
            });
    }
    // Vue clears a v-if ref before leave completes. Keep that surface until done.
    watch(target, (next, previous) => {
        if (previous !== next) {
            pending?.dispose();
            pending = undefined;
        }
        if (previous !== next)
            clearSetups(next);
        if (previous && previous !== next && operations.get(previous)?.phase !== 'leave')
            release(previous);
        startSetups();
    }, { flush: 'post' });
    if (instance) {
        onMounted(() => {
            mounted = true;
            startSetups();
        });
        onDeactivated(() => {
            active = false;
            pending?.dispose();
            pending = undefined;
            for (const [el, operation] of operations)
                if (operation.attachment)
                    cancel(el);
            clearSetups(undefined, true);
            for (const scope of scopes.values())
                scope.suspend();
        });
        onActivated(() => {
            active = true;
            for (const scope of scopes.values())
                scope.resume();
            startSetups();
        });
    }
    onScopeDispose(() => {
        disposed = true;
        pending?.dispose();
        pending = undefined;
        for (const el of operations.keys())
            cancel(el);
        operations.clear();
        const errors = [];
        try {
            clearSetups();
        }
        catch (error) {
            errors.push(error);
        }
        setups.clear();
        for (const scope of scopes.values()) {
            try {
                scope.dispose();
            }
            catch (error) {
                errors.push(error);
            }
        }
        scopes.clear();
        handles.clear();
        for (const runtime of contexts.values())
            runtime.dispose();
        contexts.clear();
        if (errors.length)
            throw new AggregateError(errors, 'Vue Web motion cleanup failed.');
    });
    function register(setup, retained = false) {
        if (disposed)
            throw new Error(process.env.NODE_ENV !== 'production' ? 'Web motion scope has been disposed.' : joltErrorCode("J1X7YHM"));
        if (typeof setup !== 'function')
            throw new TypeError(process.env.NODE_ENV !== 'production' ? 'Expected motion setup.' : joltErrorCode("JENPMXY"));
        if (setups.has(setup))
            throw new Error(process.env.NODE_ENV !== 'production' ? 'Motion setup is already registered.' : joltErrorCode("JL63FZO"));
        const record = { retained };
        setups.set(setup, record);
        try {
            startSetups();
        }
        catch (error) {
            setups.delete(setup);
            throw error;
        }
        return () => {
            if (!setups.delete(setup))
                return;
            record.scope?.dispose();
            record.scope = undefined;
            record.target = undefined;
            if (!setups.size) {
                pending?.dispose();
                pending = undefined;
            }
        };
    }
    return {
        /** Run after mount; rebuild on ref replacement and KeepAlive reactivation. */
        use: (setup) => register(setup),
        /** Retain the returned resource through KeepAlive; replace/dispose with the ref. */
        resource: (setup) => register(setup, true),
        /** Bind to <Transition v-bind="motion.transition">; keep user hooks on Vue. */
        transition: {
            css: false,
            onEnter: (el, done) => run(el, 'enter', done),
            onLeave: (el, done) => run(el, 'leave', done),
            onEnterCancelled: (el) => cancel(el, 'enter'),
            onLeaveCancelled: (el) => cancel(el, 'leave'),
        },
        animate(keyframes, transition) {
            const el = element(target.value);
            return remember(el, owned(el).animate(el, keyframes, transition));
        },
        set(values) {
            const el = element(target.value);
            return remember(el, owned(el).set(el, values));
        },
        /** The scope that owns work on the current element, for feature functions. */
        scope() {
            return owned(element(target.value));
        },
        stop(properties, config) {
            const el = element(target.value);
            if (options.runtime)
                for (const handle of handles.get(el) ?? [])
                    handle.stop(properties, config);
            else
                context(el).stop(el, properties, config);
        },
        configure(config) {
            if (disposed)
                throw new Error(process.env.NODE_ENV !== 'production' ? 'Web motion scope has been disposed.' : joltErrorCode("J1X7YHM"));
            if (options.runtime)
                throw new Error(process.env.NODE_ENV !== 'production' ? 'Configure a borrowed runtime through its host owner.' : joltErrorCode("JPITRM2"));
            for (const runtime of contexts.values())
                runtime.configure(config);
            settings = { ...settings, ...config };
        },
    };
}
/** Retained DOM drawing; borrows an optional runtime without disposing its owner. */
export function useShape(options, context = {}) {
    const target = shallowRef(null);
    const motion = useWebMotion(target, context);
    let drawing;
    motion.resource((_scope, element, runtime) => {
        drawing = shape(runtime, element, { ...options, unload: options.unload ?? 'pause' });
        return drawing;
    });
    return {
        ref(element) {
            const node = element && ('$el' in element ? element.$el : element);
            if (node) {
                const view = node.ownerDocument?.defaultView;
                if (!view || !(node instanceof view.HTMLElement))
                    throw new TypeError(process.env.NODE_ENV !== 'production' ? 'useShape needs an HTMLElement or a component with one root HTMLElement.' : joltErrorCode("JVZSRDK"));
            }
            target.value = node;
        },
        get current() {
            return drawing?.disposed ? undefined : drawing;
        },
    };
}
/** SSR starts at false; after mount observe the effective preference of one runtime. */
export function useReducedMotion(borrowed) {
    if (!getCurrentScope())
        throw new Error(process.env.NODE_ENV !== 'production' ? 'useReducedMotion requires a Vue setup scope.' : joltErrorCode("JYJR3FG"));
    const instance = getCurrentInstance();
    if (!instance && !borrowed)
        throw new Error(process.env.NODE_ENV !== 'production' ? 'Pass a runtime outside a mounted Vue component.' : joltErrorCode("J8R8N1E"));
    const value = shallowRef(borrowed?.reducedMotion() ?? false);
    let owned, off, disposed = false;
    const start = () => {
        if (disposed)
            return;
        off?.();
        const runtime = borrowed ??
            (owned ??= createWebRuntime(instance.vnode.el?.ownerDocument ?? document));
        value.value = runtime.reducedMotion();
        off = runtime.onReducedMotion((reduced) => {
            value.value = reduced;
        });
    };
    if (instance) {
        onMounted(start);
        onActivated(start);
        onDeactivated(() => {
            off?.();
            off = undefined;
        });
    }
    else
        start();
    onScopeDispose(() => {
        disposed = true;
        off?.();
        owned?.dispose();
    });
    return readonly(value);
}
/** DOM counterpart to the native group; children must have stable Vue keys. */
export const JoltTransitionGroup = /* @__PURE__ */ defineComponent({
    name: 'JoltTransitionGroup',
    inheritAttrs: false,
    props: {
        tag: { type: String, default: 'div' },
        runtime: Object,
        enter: { type: Boolean, default: true },
        leave: {
            type: [String, Object, Boolean],
            default: 'fadeOut',
        },
        move: {
            type: [String, Object],
            default: 'snappy',
        },
    },
    setup(props, { slots, attrs }) {
        const host = shallowRef(null);
        let owned, animation;
        const stop = () => {
            animation?.stop();
            animation = undefined;
        };
        onBeforeUpdate(() => {
            if (!host.value?.isConnected)
                return;
            const runtime = props.runtime ?? (owned ??= createWebRuntime(host.value.ownerDocument));
            const move = typeof props.move === 'string' ? springs[props.move] : props.move;
            animation = animateLayout(runtime, host.value, {
                ...move,
                enter: props.enter,
                exit: props.leave,
            });
        });
        onDeactivated(stop);
        onScopeDispose(() => {
            stop();
            owned?.dispose();
        });
        return () => h(props.tag, { ...attrs, ref: host }, slots.default?.());
    },
});
import { errorCode as joltErrorCode } from '../../core/error-code.js'
//# sourceMappingURL=index.js.map