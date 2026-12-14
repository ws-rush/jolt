import { type ShadowProperty, type Property, type KeyframeProperty, type Scalar } from './properties.js';
export declare function parseColor(document: Document, value: string): number;
export declare function borderBox(target: HTMLElement, css?: CSSStyleDeclaration): {
    width: number;
    height: number;
};
/** Split CSS components without splitting calc(), color() or var() arguments. */
export declare function components(value: string): string[];
/** One outer shadow, matching the existing iOS parameter contract. No silent list flattening. */
export declare function readShadow(target: HTMLElement, css?: CSSStyleDeclaration): Record<ShadowProperty, number>;
export declare function readProperty(target: HTMLElement, p: Property, css?: CSSStyleDeclaration): number;
/** Resolve browser syntax against the real cascade, without changing a running effect. */
export declare function resolveProperty(target: HTMLElement, p: Property, source: KeyframeProperty, value: Scalar): number;
//# sourceMappingURL=style.d.ts.map