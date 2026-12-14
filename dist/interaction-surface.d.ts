import type { View } from '@nativescript/core';
import type { Target } from './types.js';
export interface InteractionSurface {
    readonly disposed: boolean;
    /** Existing animations retain their driver until they end. Disables future opt-in. */
    dispose(): void;
}
/** Opt a view/subtree into native geometry updates before starting its animations. */
export declare function interactionSurface(target: Target): InteractionSurface;
/** Evaluated at animation start; no per-frame JS traversal. */
export declare function hasInteractionSurface(view: View): boolean;
//# sourceMappingURL=interaction-surface.d.ts.map