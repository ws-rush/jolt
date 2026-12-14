import { toView } from './animate.js';
const surfaces = new WeakMap();
/** Opt a view/subtree into native geometry updates before starting its animations. */
export function interactionSurface(target) {
    const view = toView(target);
    let tokens = surfaces.get(view);
    if (!tokens)
        surfaces.set(view, (tokens = new Set()));
    const token = {};
    tokens.add(token);
    let disposed = false;
    return {
        get disposed() {
            return disposed;
        },
        dispose() {
            if (disposed)
                return;
            disposed = true;
            tokens.delete(token);
            if (!tokens.size)
                surfaces.delete(view);
        },
    };
}
/** Evaluated at animation start; no per-frame JS traversal. */
export function hasInteractionSurface(view) {
    let current = view;
    while (current) {
        if (surfaces.get(current)?.size)
            return true;
        current = current.parent;
    }
    return false;
}
//# sourceMappingURL=interaction-surface.js.map