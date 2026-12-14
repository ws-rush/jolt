import { createEffect, createSignal, getOwner, onCleanup } from 'solid-js';
import { requireSolid1Binding } from '../../frameworks/solid-version.js';
import { animateBinding, presenceBinding, motionBinding, pressBinding, hoverBinding, inViewBinding, } from '../frameworks/binding.js';
function motionDirective(options) {
    requireSolid1Binding('@rafaelaugusto/jolt/web/solid');
    return (node, setup) => {
        if (!getOwner())
            throw new Error(process.env.NODE_ENV !== 'production' ? 'Motion directives require a Solid owner.' : joltErrorCode("JRP6LER"));
        let binding;
        onCleanup(() => binding?.destroy());
        createEffect(() => {
            if (binding)
                binding.update(setup());
            else
                binding = motionBinding(node, setup(), options);
        });
    };
}
function animateDirective(options) {
    requireSolid1Binding('@rafaelaugusto/jolt/web/solid');
    return (node, value) => {
        if (!getOwner())
            throw new Error(process.env.NODE_ENV !== 'production' ? 'Motion directives require a Solid owner.' : joltErrorCode("JRP6LER"));
        // First effect applies the declaration after render; server effects do not run.
        let live;
        onCleanup(() => live?.destroy());
        createEffect(() => {
            live ??= animateBinding(node, undefined, options);
            live.update(value());
        });
    };
}
function pressDirective(options) {
    requireSolid1Binding('@rafaelaugusto/jolt/web/solid');
    return (node, value) => {
        if (!getOwner())
            throw new Error(process.env.NODE_ENV !== 'production' ? 'Motion directives require a Solid owner.' : joltErrorCode("JRP6LER"));
        let live;
        onCleanup(() => live?.destroy());
        createEffect(() => {
            if (!live)
                live = pressBinding(node, value(), options);
            else
                live.update(value());
        });
    };
}
function valueDirective(options, create) {
    requireSolid1Binding('@rafaelaugusto/jolt/web/solid');
    return (node, value) => {
        if (!getOwner())
            throw new Error(process.env.NODE_ENV !== 'production' ? 'Motion directives require a Solid owner.' : joltErrorCode("JRP6LER"));
        let live;
        onCleanup(() => live?.destroy());
        createEffect(() => {
            if (!live)
                live = create(node, value(), options);
            else
                live.update(value());
        });
    };
}
export function createDirectives(options = {}) {
    return {
        motion: motionDirective(options),
        animate: animateDirective(options),
        press: pressDirective(options),
        hover: valueDirective(options, hoverBinding),
        inView: valueDirective(options, inViewBinding),
    };
}
export const motion = /* @__PURE__ */ motionDirective({});
export const animate = /* @__PURE__ */ animateDirective({});
export const press = /* @__PURE__ */ pressDirective({});
export const hover = /* @__PURE__ */ valueDirective({}, hoverBinding);
export const inView = /* @__PURE__ */ valueDirective({}, inViewBinding);
/** Use `show()` with Show and `use:presence` on one retained root. SSR reads only the boolean. */
export function createPresence(present, options = {}) {
    requireSolid1Binding('@rafaelaugusto/jolt/web/solid');
    if (!getOwner())
        throw new Error(process.env.NODE_ENV !== 'production' ? 'Presence requires a Solid owner.' : joltErrorCode("JHQGOK3"));
    const [retained, retain] = createSignal(present());
    let binding, disposed = false;
    onCleanup(() => {
        disposed = true;
        binding?.destroy();
        binding = undefined;
    });
    createEffect(() => {
        const next = present();
        if (next)
            retain(true);
        binding?.update(next);
        if (!binding && !next)
            retain(false);
    });
    return {
        show: () => present() || retained(),
        presence(node) {
            let current;
            onCleanup(() => {
                current?.destroy();
                if (binding === current)
                    binding = undefined;
            });
            // A newly cloned Solid template can still belong to an inert document.
            // Like the other directives, acquire its runtime only after insertion.
            createEffect(() => {
                if (!current) {
                    if (binding && !binding.disposed)
                        throw new Error(process.env.NODE_ENV !== 'production' ? 'Presence requires exactly one root.' : joltErrorCode("JO1H5TE"));
                    current = presenceBinding(node, present(), () => {
                        if (!disposed && !present())
                            retain(false);
                    }, options);
                    binding = current;
                }
                else
                    current.update(present());
            });
        },
    };
}
import { errorCode as joltErrorCode } from '../../core/error-code.js'
//# sourceMappingURL=index.js.map