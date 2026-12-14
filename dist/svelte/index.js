import { animateBinding, pressBinding, } from '../frameworks/native-binding.js';
/** Svelte Native action: `use:animate={'fadeInUp'}`. Receives a nativeView wrapper. */
export function animate(node, value) {
    return animateBinding(node, value);
}
/** Svelte Native action: `use:press={{ scale: 0.96 }}`. */
export function press(node, value) {
    return pressBinding(node, value);
}
//# sourceMappingURL=index.js.map