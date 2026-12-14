import type { ColorProperty } from './color.js';
import type { DecorationProperty } from './decoration.js';
export type NumericProperty = 'opacity' | 'x' | 'y' | 'scaleX' | 'scaleY' | 'rotate' | 'rotateX' | 'rotateY';
export type Property = NumericProperty | ColorProperty | DecorationProperty;
export declare const defaults: Record<NumericProperty, number>;
/** How close to its target a spring or decay has to be to count as settled. */
export declare const precision: Record<Property, number>;
//# sourceMappingURL=properties.d.ts.map