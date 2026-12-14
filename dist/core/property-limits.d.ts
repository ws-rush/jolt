/** Numeric sample budgets, shared by explicit native/browser property adapters. */
export declare const propertyLimits: Readonly<{
    components: 64;
    memberSamples: 262144;
    groupSamples: 1048576;
}>;
export declare function checkPropertySamples(samples: number, components: number): void;
export declare function checkPropertyGroupSamples(components: number): void;
//# sourceMappingURL=property-limits.d.ts.map