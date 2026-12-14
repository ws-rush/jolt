import { call, use } from '../engine.js';
import { bottomSheet as bottomSheetInBottomSheet } from '../features/bottom-sheet.js';
export function bottomSheet(motion, ...args) {
    return use(motion, (runtime) => call(bottomSheetInBottomSheet, runtime, args));
}
//# sourceMappingURL=bottom-sheet.js.map