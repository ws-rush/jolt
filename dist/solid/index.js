import { createRenderEffect, onCleanup } from 'solid-js';
import { requireSolid1Binding } from '../frameworks/solid-version.js';
import { animateBinding, pressBinding, } from '../frameworks/native-binding.js';
/** Solid Native directive: `use:animate={value}` on a DOMiNATIVE NativeScript view. */
export function animate(node, value) {
    requireSolid1Binding('@rafaelaugusto/jolt/solid');
    const binding = animateBinding(node);
    onCleanup(() => binding.destroy());
    createRenderEffect(() => binding.update(value()));
}
/** Solid Native directive: `use:press={value}`. */
export function press(node, value) {
    requireSolid1Binding('@rafaelaugusto/jolt/solid');
    const binding = pressBinding(node);
    onCleanup(() => binding.destroy());
    createRenderEffect(() => binding.update(value()));
}
//# sourceMappingURL=index.js.map