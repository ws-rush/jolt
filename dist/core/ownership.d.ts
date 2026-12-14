/** A registry per runtime/context. Tokens prevent old cleanup from changing a newer owner. */
export declare function createOwnership<Target extends object, Property extends string>(): {
    get(target: Target, property: Property): symbol | undefined;
    claim(target: Target, property: Property): symbol;
    invalidate(target: Target, properties?: readonly Property[]): void;
};
//# sourceMappingURL=ownership.d.ts.map