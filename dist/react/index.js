import { useCallback, useLayoutEffect, useRef } from 'react';
import { animateBinding, pressBinding, } from '../frameworks/native-binding.js';
/** React NativeScript ref hook. Reconciles ref replacements after every commit. */
export function useAnimate(ref, value) {
    const state = useRef();
    const ensure = useCallback(() => {
        const node = ref.current;
        if (!node) {
            state.current?.binding.destroy();
            state.current = undefined;
            return;
        }
        if (state.current?.node !== node) {
            state.current?.binding.destroy();
            state.current = { node, binding: animateBinding(node) };
        }
        return state.current;
    }, [ref]);
    useLayoutEffect(() => {
        const current = ensure();
        if (current && !Object.is(current.value, value)) {
            current.value = value;
            current.binding.update(value);
        }
    });
    useLayoutEffect(() => () => {
        state.current?.binding.destroy();
        state.current = undefined;
    }, []);
    return useCallback((animation) => {
        const current = ensure();
        if (!current)
            throw new Error(process.env.NODE_ENV !== 'production' ? 'useAnimate requires a mounted NativeScript ref.' : joltErrorCode("JQTUA93"));
        return current.binding.update(animation, true);
    }, [ensure]);
}
export function usePress(ref, value) {
    const state = useRef();
    useLayoutEffect(() => {
        const node = ref.current;
        if (!node) {
            state.current?.binding.destroy();
            state.current = undefined;
            return;
        }
        if (state.current?.node !== node) {
            state.current?.binding.destroy();
            state.current = { node, binding: pressBinding(node, value), value };
        }
        else if (!Object.is(state.current.value, value)) {
            state.current.value = value;
            state.current.binding.update(value);
        }
    });
    useLayoutEffect(() => () => {
        state.current?.binding.destroy();
        state.current = undefined;
    }, []);
}
import { errorCode as joltErrorCode } from '../core/error-code.js'
//# sourceMappingURL=index.js.map