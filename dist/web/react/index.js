'use client';
import { useCallback, useEffect, useRef, useState } from 'react';
import { animateBinding, presenceBinding, motionBinding, pressBinding, hoverBinding, inViewBinding, } from '../frameworks/binding.js';
/** DOM work starts after commit. React SSR never reads a ref or creates a runtime. */
export function useAnimate(ref, value, options = {}) {
    const state = useRef(undefined);
    const ensure = useCallback(() => {
        const node = ref.current;
        const old = state.current;
        if (old &&
            (old.node !== node || old.runtime !== options.runtime || old.binding.disposed)) {
            old.binding.destroy();
            state.current = undefined;
        }
        if (node && !state.current)
            state.current = {
                node,
                runtime: options.runtime,
                binding: animateBinding(node, undefined, options),
            };
        return state.current?.binding;
    }, [ref, options.runtime]);
    useEffect(() => {
        ensure()?.update(value);
    });
    useEffect(() => () => {
        state.current?.binding.destroy();
        state.current = undefined;
    }, []);
    return useCallback((animation) => {
        const binding = state.current?.binding;
        if (!binding || state.current?.node !== ref.current || binding.disposed)
            throw new Error(process.env.NODE_ENV !== 'production' ? 'useAnimate requires a committed DOM ref.' : joltErrorCode("JUN7XBH"));
        return binding.update(animation, true);
    }, [ref]);
}
export function usePress(ref, value, options = {}) {
    const state = useRef(undefined);
    useEffect(() => {
        const node = ref.current, old = state.current;
        if (old &&
            (old.node !== node || old.runtime !== options.runtime || old.binding.disposed)) {
            old.binding.destroy();
            state.current = undefined;
        }
        if (node && !state.current)
            state.current = {
                node,
                runtime: options.runtime,
                binding: pressBinding(node, value, options),
            };
        else
            state.current?.binding.update(value);
    });
    useEffect(() => () => {
        state.current?.binding.destroy();
        state.current = undefined;
    }, []);
}
function useValueBinding(ref, value, options, create) {
    const state = useRef(undefined);
    useEffect(() => {
        const node = ref.current, old = state.current;
        if (old &&
            (old.node !== node || old.runtime !== options.runtime || old.binding.disposed)) {
            old.binding.destroy();
            state.current = undefined;
        }
        if (node && !state.current)
            state.current = {
                node,
                runtime: options.runtime,
                binding: create(node, value, options),
            };
        else
            state.current?.binding.update(value);
    });
    useEffect(() => () => {
        state.current?.binding.destroy();
        state.current = undefined;
    }, []);
}
/** Values while a mouse or pen hovers the element, as CSS `:hover` would apply them. */
export function useHover(ref, value, options = {}) {
    useValueBinding(ref, value, options, hoverBinding);
}
/** Plays the animation once, when the element first scrolls into view. */
export function useInView(ref, value, options = {}) {
    useValueBinding(ref, value, options, inViewBinding);
}
/** Own runtime resources for this committed DOM ref. Memoize setup to preserve the resource graph. */
export function useMotion(ref, setup, options = {}) {
    const state = useRef(undefined);
    useEffect(() => {
        const node = ref.current, old = state.current;
        if (old &&
            (old.node !== node || old.runtime !== options.runtime || old.binding.disposed)) {
            old.binding.destroy();
            state.current = undefined;
        }
        if (node && !state.current)
            state.current = {
                node,
                runtime: options.runtime,
                binding: motionBinding(node, setup, options),
            };
        else
            state.current?.binding.update(setup);
    });
    useEffect(() => () => {
        state.current?.binding.destroy();
        state.current = undefined;
    }, []);
}
/** Render while the returned boolean is true; retain the same ref/key through an interrupted exit. */
export function usePresence(ref, present, options = {}) {
    const [retained, retain] = useState(present);
    const latest = useRef(present);
    const state = useRef(undefined);
    useEffect(() => {
        latest.current = present;
        if (present)
            retain(true);
        const node = ref.current, old = state.current;
        if (old &&
            (old.node !== node || old.runtime !== options.runtime || old.binding.disposed)) {
            old.binding.destroy();
            state.current = undefined;
        }
        if (node && !state.current)
            state.current = {
                node,
                runtime: options.runtime,
                binding: presenceBinding(node, present, () => {
                    if (!latest.current)
                        retain(false);
                }, options),
            };
        else
            state.current?.binding.update(present, options);
        if (!node && !present)
            retain(false);
    });
    useEffect(() => () => {
        state.current?.binding.destroy();
        state.current = undefined;
    }, []);
    return present || retained;
}
import { errorCode as joltErrorCode } from '../../core/error-code.js'
//# sourceMappingURL=index.js.map