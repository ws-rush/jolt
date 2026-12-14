import { isAndroid } from '@nativescript/core';
import { iosGradientText } from './ios.js';
import { androidGradientText } from './android.js';
let override;
export function setTextPainterFactory(factory) {
    override = factory;
}
export const createTextPainter = (label, paint) => (override ?? (isAndroid ? androidGradientText : iosGradientText))(label, paint);
//# sourceMappingURL=native.js.map