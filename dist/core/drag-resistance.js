import { clampDrag } from './drag-physics.js';
/** Bounded resistance; coordinates and the resistance length are DIPs. */
export function resistDrag(value, bounds, length) {
    const edge = clampDrag(value, bounds);
    const distance = value - edge;
    return edge + (distance / (1 + Math.abs(distance) / length)) * 0.55;
}
/** Recover the finger-space origin when grabbing an already rubberbanded pose. */
export function resumeDrag(value, bounds, length) {
    const edge = clampDrag(value, bounds);
    const distance = value - edge;
    // A native edge spring or external owner can exceed the usual resistance range.
    // Expand it for this gesture so every finite visible pose has a stable inverse.
    length = Math.max(length, Math.abs(distance) * 4);
    return { origin: edge + distance / (0.55 - Math.abs(distance) / length), length };
}
//# sourceMappingURL=drag-resistance.js.map