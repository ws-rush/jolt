import { createGestureSheet } from '../bottom-sheet.js';
import { createScrollSheet, scrollSheetAvailable } from '../scroll-sheet.js';
import { sheetSetup } from '../sheet-setup.js';
import { gestureSheetHost } from './gesture-sheet.js';
export function bottomSheet(runtime, target, options) {
    runtime.assert();
    const host = gestureSheetHost(runtime);
    const setup = sheetSetup(target, options, host);
    return options.execution === 'scroll' ||
        (options.execution === 'auto' && scrollSheetAvailable(target, options, setup.view))
        ? createScrollSheet(target, options, host, setup)
        : createGestureSheet(target, options, host, setup);
}
//# sourceMappingURL=bottom-sheet.js.map