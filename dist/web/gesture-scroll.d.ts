import type { InteractionHost } from './interaction.js';
export interface WebGestureScrollOptions {
    /** Declared descendant scroll container. Its eligible nested containers join automatically. */
    element: HTMLElement;
    axis?: 'x' | 'y';
    friction?: number;
}
export declare function createGestureScroll(surface: HTMLElement, options: WebGestureScrollOptions, host: InteractionHost): {
    axis: "x" | "y";
    stop: () => void;
    begin(event: PointerEvent): void;
    consume: (delta: number, panel: number, bounds: readonly [number, number]) => {
        panel: number;
        scroll: number[];
        remaining: number;
    };
    release(velocity: number, panel: () => number, bounds: () => readonly [number, number], write: (position: number) => void): void;
    readonly active: boolean;
};
//# sourceMappingURL=gesture-scroll.d.ts.map