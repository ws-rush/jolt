import { call, use } from '../engine.js';
import { bottomSheet as bottomSheetInGestureSheet } from '../features/gesture-sheet.js';
export function bottomSheet(motion, ...args) {
    return use(motion, (runtime) => call(bottomSheetInGestureSheet, runtime, args));
}
//# sourceMappingURL=gesture-sheet.js.map