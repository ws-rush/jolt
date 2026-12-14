export const decorationProperties = [
    'borderRadius',
    'borderWidth',
    'shadowOpacity',
    'shadowRadius',
    'shadowOffsetX',
    'shadowOffsetY',
    'elevation',
    'translationZ',
];
export const isDecorationProperty = (key) => decorationProperties.includes(key);
export function clampDecoration(property, value) {
    if (property === 'shadowOpacity')
        return Math.max(0, Math.min(1, value));
    return property === 'borderRadius' ||
        property === 'borderWidth' ||
        property === 'shadowRadius' ||
        property === 'elevation'
        ? Math.max(0, value)
        : value;
}
//# sourceMappingURL=decoration.js.map