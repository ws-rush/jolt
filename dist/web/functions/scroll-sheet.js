import { createScrollSheet } from '../scroll-sheet.js';
import { scrollSheetFeature } from '../scroll-sheet-host.js';
import { sheetSetup } from '../sheet-setup.js';
/**
 * The sheet on the browser's own scrolling alone, without the gesture engine. It runs on
 * the core unless another feature already attached the engine.
 */
export function bottomSheet(motion, target, options) {
    return scrollSheetFeature(motion, (host) => {
        const setup = sheetSetup(target, options, host);
        if (options.execution !== undefined && options.execution !== 'scroll')
            throw new TypeError(process.env.NODE_ENV !== 'production' ? "This entry runs sheets on native scrolling; import bottomSheet from @rafaelaugusto/jolt/web/bottom-sheet for 'gestures' or 'auto'." : joltErrorCode("JX6W38R"));
        return createScrollSheet(target, options, host, setup);
    });
}
import { errorCode as joltErrorCode } from '../../core/error-code.js'
//# sourceMappingURL=scroll-sheet.js.map