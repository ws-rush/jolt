export type DecorationProperty = 'borderRadius' | 'borderWidth' | 'shadowOpacity' | 'shadowRadius' | 'shadowOffsetX' | 'shadowOffsetY' | 'elevation' | 'translationZ';
export declare const decorationProperties: readonly DecorationProperty[];
export declare const isDecorationProperty: (key: string) => key is DecorationProperty;
export declare function clampDecoration(property: DecorationProperty, value: number): number;
//# sourceMappingURL=decoration.d.ts.map