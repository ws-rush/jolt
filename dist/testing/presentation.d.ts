type Frame = (callback: () => void) => () => void;
/**
 * NativeScript's first RAF outside a frame is a macrotask, not a display tick.
 * Three nested callbacks cross at least two display ticks before reading a held
 * presentation. Never poll for an expected value or retry a failed assertion.
 */
export declare function waitForPresentation(frame: Frame, signal?: {
    readonly aborted: boolean;
}): Promise<void>;
export {};
//# sourceMappingURL=presentation.d.ts.map