/** Small cancellation contract that works without browser globals in NativeScript. */
export interface SharedReturnSignal {
    readonly aborted: boolean;
    addEventListener(type: 'abort', listener: () => void, options?: {
        once?: boolean;
    }): void;
    removeEventListener(type: 'abort', listener: () => void): void;
}
export declare class ReturnScope {
    readonly signal: SharedReturnSignal;
    readonly abort: () => void;
    constructor();
}
//# sourceMappingURL=return-signal.d.ts.map