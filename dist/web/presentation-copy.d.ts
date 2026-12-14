export interface PresentationCopy {
    element: HTMLElement;
    rect: DOMRect;
}
export declare function copySpace(element: HTMLElement): boolean;
export declare function presentationCopy(element: HTMLElement, budget: {
    remaining: number;
}, layoutExit?: boolean): PresentationCopy;
//# sourceMappingURL=presentation-copy.d.ts.map