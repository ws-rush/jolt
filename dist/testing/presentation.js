/**
 * NativeScript's first RAF outside a frame is a macrotask, not a display tick.
 * Three nested callbacks cross at least two display ticks before reading a held
 * presentation. Never poll for an expected value or retry a failed assertion.
 */
export function waitForPresentation(frame, signal) {
    return new Promise((resolve, reject) => {
        let cancel = () => { }, callbacks = 0, done = false;
        const finish = (error) => {
            if (done)
                return;
            done = true;
            clearTimeout(timer);
            cancel();
            if (error)
                reject(error);
            else
                resolve();
        };
        const timer = setTimeout(() => finish(new Error(process.env.NODE_ENV !== 'production' ? 'Sampling presentation timed out after 1500 ms.' : joltErrorCode("J0J5LXB"))), 1500);
        const next = () => {
            if (signal?.aborted) {
                finish(new Error(process.env.NODE_ENV !== 'production' ? 'Sampling check cancelled.' : joltErrorCode("JYX4HJ3")));
                return;
            }
            try {
                cancel = frame(() => {
                    if (done)
                        return;
                    if (signal?.aborted)
                        finish(new Error(process.env.NODE_ENV !== 'production' ? 'Sampling check cancelled.' : joltErrorCode("JYX4HJ3")));
                    else if (++callbacks === 3)
                        finish();
                    else
                        next();
                });
            }
            catch (error) {
                finish(error instanceof Error ? error : new Error(String(error)));
            }
        };
        next();
    });
}
import { errorCode as joltErrorCode } from '../core/error-code.js'
//# sourceMappingURL=presentation.js.map