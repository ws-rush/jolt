import { properties, } from './properties.js';
export { properties };
export const multiplicative = (property) => property === 'opacity' || property.startsWith('scale');
export const identity = (property) => (multiplicative(property) ? 1 : 0);
export const keyOf = (property, layer) => JSON.stringify([property, layer ?? null]);
//# sourceMappingURL=types.js.map