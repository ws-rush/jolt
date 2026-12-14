import { type Property } from './core/properties.js';
export { precision, type NumericProperty, type Property } from './core/properties.js';
import { type View } from '@nativescript/core';
export declare function isProperty(key: string): key is Property;
export declare function readValue(view: View, property: Property): number;
export declare function writeValue(view: View, property: Property, value: number): void;
//# sourceMappingURL=properties.d.ts.map