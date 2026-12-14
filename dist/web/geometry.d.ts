/** The DOM parent chain can continue beyond an element's rendered coordinate root. */
export declare function topLayer(element: Element): boolean;
/** Includes the top-layer root, whose own transform still affects descendants. */
export declare function renderedAncestors(target: Element): Generator<Element>;
export declare function identityTransform(element: Element, css: CSSStyleDeclaration): boolean;
/** Pure 2D translations preserve the viewport's distances and angles. */
export declare function translationTransform(element: Element, css: CSSStyleDeclaration): boolean;
/** Validate only ancestors participating in this rendered coordinate space. */
export declare function assertDragSpace(target: HTMLElement, baselineIdentity: boolean, translatedAncestors?: boolean | ((node: Element) => boolean)): void;
//# sourceMappingURL=geometry.d.ts.map