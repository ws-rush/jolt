export interface StyleConflict {
    readonly property: string;
    readonly previous: string;
    readonly current: string;
}
/** Keep diagnostics useful without retaining the DOM node after disposal. */
export declare function surfaceConflict(target: HTMLElement, changes: StyleConflict[]): Error & {
    name: string;
    element: string;
    changes: Readonly<{
        property: string;
        previous: string;
        current: string;
    }>[];
};
//# sourceMappingURL=surface-conflict.d.ts.map