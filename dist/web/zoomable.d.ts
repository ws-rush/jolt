import { type InteractionHost, type WebInteraction, type Uses } from './interaction.js';
export interface WebZoomState {
    x: number;
    y: number;
    scale: number;
    progress: number;
    pending: boolean;
}
export interface WebPhotoDismissal {
    readonly state: Readonly<WebZoomState>;
    readonly velocity: number;
    cancel(): boolean;
    complete(): boolean;
}
export interface WebZoomableOptions {
    viewport?: HTMLElement;
    scale?: readonly [number, number];
    doubleTap?: number;
    dismiss?: 'vertical' | false;
    backdrop?: HTMLElement;
    chrome?: HTMLElement;
    onDismiss?: (intent: WebPhotoDismissal) => void;
    onSettled?: (state: Readonly<WebZoomState>) => void;
    onError?: (error: Error) => void;
}
export interface WebZoomable extends WebInteraction {
    readonly ready: boolean;
    readonly error: Error | undefined;
    readonly state: Readonly<WebZoomState>;
    /** Viewport-local CSS coordinates. Browser page zoom remains browser-owned. */
    zoomTo(scale: number, focus?: {
        x: number;
        y: number;
    }, animated?: boolean): void;
    reset(animated?: boolean): void;
    requestDismiss(): void;
    cancelDismiss(): void;
    remeasure(): void;
}
export declare function createZoomable(image: HTMLImageElement, options: WebZoomableOptions, host: InteractionHost & Uses<'bindLayer' | 'gestures' | 'motionValue'>): WebZoomable;
//# sourceMappingURL=zoomable.d.ts.map