export interface WebReturnContext {
    readonly key: string;
    readonly signal: AbortSignal;
}
export interface WebReturnTarget {
    key: string;
    resolve(context: WebReturnContext): HTMLElement | null | undefined | Promise<HTMLElement | null | undefined>;
    timeout?: number;
    fallbackFocus?: () => HTMLElement | undefined;
}
export interface WebListTargetOptions {
    container: HTMLElement;
    indexOf(key: string): number;
    /** Realize/scroll the current index. May await the framework's DOM commit. */
    scrollToIndex(index: number, context: WebReturnContext): void | Promise<void>;
    viewForKey(key: string): HTMLElement | undefined;
    keyOf(view: HTMLElement): string | undefined;
}
/** Never retain a cell or index across a route. Revalidate identity and two layout frames. */
export declare function resolveListTarget(context: WebReturnContext, options: WebListTargetOptions): Promise<HTMLElement | undefined>;
//# sourceMappingURL=return-target.d.ts.map