import type { Uses } from './interaction.js';
import type { PlatformHost, ScrollSheetHost } from './platform-host.js';
export interface WebKeyboardState {
    readonly visible: boolean;
    /** Layout viewport CSS pixels covered from the bottom; zero for floating keyboards. */
    readonly height: number;
    /** Browsers do not expose the native keyboard curve or duration. */
    readonly duration: 0;
    readonly transition: {
        readonly duration: 0;
    };
    readonly backend: 'virtual-keyboard' | 'visual-viewport' | 'none';
    readonly accuracy: 'exact' | 'estimated' | 'unavailable';
    readonly rect: Readonly<{
        left: number;
        top: number;
        right: number;
        bottom: number;
    }>;
}
export interface WebKeyboardOptions {
    offset?: number;
}
export interface WebKeyboardSubscription {
    (): void;
    readonly disposed: boolean;
    readonly paused: boolean;
    pause(): void;
    play(): void;
    dispose(): void;
    cancel(): void;
    snapshot(): WebKeyboardState;
}
type KeyboardHost = Pick<ScrollSheetHost, 'identity' | 'document' | 'error' | 'register'>;
export declare function createKeyboardSubscription(callback: (state: WebKeyboardState) => void, host: KeyboardHost): WebKeyboardSubscription;
export declare function createKeyboardFollower(target: HTMLElement, options: WebKeyboardOptions, host: PlatformHost & Uses<'bindLayer' | 'motionValue'>): WebKeyboardSubscription;
export {};
//# sourceMappingURL=keyboard.d.ts.map