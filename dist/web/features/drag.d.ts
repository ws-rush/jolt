import { type WebDragOptions, dragOptions } from '../drag.js';
import { type WebRuntime } from '../runtime.js';
export declare function drag(runtime: WebRuntime, target: HTMLElement, options?: WebDragOptions): {
    readonly dragging: boolean;
    readonly settling: boolean;
    readonly paused: boolean;
    readonly disposed: boolean;
    readonly position: import("../drag.js").DragPoint;
    pause(): void;
    play(): void;
    readonly animation: (import("../types.js").PlaybackAnimation & {
        readonly ready: Promise<void>;
    }) | undefined;
    update(state: {
        disabled: boolean;
    }): void;
    cancel: () => void;
    dispose: () => void;
};
export declare function dragValue(runtime: WebRuntime, target: HTMLElement, config: ReturnType<typeof dragOptions>): {
    readonly dragging: boolean;
    readonly settling: boolean;
    readonly paused: boolean;
    readonly disposed: boolean;
    readonly position: import("../drag.js").DragPoint;
    pause(): void;
    play(): void;
    readonly animation: (import("../types.js").PlaybackAnimation & {
        readonly ready: Promise<void>;
    }) | undefined;
    update(state: {
        disabled: boolean;
    }): void;
    cancel: () => void;
    dispose: () => void;
};
export declare function holdDragLayout(runtime: WebRuntime, target: HTMLElement, contactTime: number, contact?: PointerEvent): () => void;
//# sourceMappingURL=drag.d.ts.map