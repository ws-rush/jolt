export declare function invokeAppKit(object: any, selector: string, args: readonly (readonly [any, unknown])[], result?: boolean): any;
/** A display link is allocated on first demand and invalidated on last release. */
export declare function onDisplayFrame(view: any, task: () => void): () => void;
declare let policy: 'user' | 'always' | 'never';
export declare const appKitTimeScale: () => number;
export declare function configure(options: {
    timeScale?: number;
    reducedMotion?: typeof policy;
}): void;
export declare function reducedMotion(): boolean;
export declare function onReducedMotion(listener: (reduced: boolean) => void): () => void;
export declare function watchWindow(view: any, listener: (visible: boolean) => void): () => void;
export {};
//# sourceMappingURL=appkit-clock.d.ts.map