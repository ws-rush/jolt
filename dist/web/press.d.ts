import type { PlaybackAnimation, SpringName, Transition, Values } from './types.js';
/** A drag admitted from a press target cancels feedback for that contact only. */
export declare function cancelPressContact(target: Element, pointer: number): void;
export interface WebPressState {
    disabled?: boolean;
    loading?: boolean;
}
export interface WebPressOptions extends WebPressState {
    haptic?: import('../core/haptic.js').HapticStyle | false;
    transition?: Transition | SpringName;
}
export interface WebPress {
    readonly pressed: boolean;
    /** Latest finite feedback transition, including its cancellation result. */
    readonly animation?: PlaybackAnimation & {
        readonly ready: Promise<void>;
    };
    update(state: WebPressState): void;
    dispose(): void;
}
export declare function validatePressState(state: WebPressState): void;
/** Input only: the context owns the private contribution and finite playback. */
export declare function createPress(target: HTMLElement, values: Values, options: WebPressOptions, animate: (values: Values) => NonNullable<WebPress['animation']>, remove: () => void, feedback?: () => void): {
    handle: WebPress;
    detach: () => void;
    refresh: () => void;
};
//# sourceMappingURL=press.d.ts.map