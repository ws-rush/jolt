import { isAndroid } from '@nativescript/core';
import { iosShape } from './ios.js';
import { androidShape } from './android.js';
let override;
/** Internal injection for lifecycle tests. */
export function setShapeFactory(value) {
    override = value;
}
export const createShape = (view, style, frame) => (override ?? (isAndroid ? androidShape : iosShape))(view, style, frame);
//# sourceMappingURL=native.js.map