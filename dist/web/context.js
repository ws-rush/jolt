const contexts = new WeakMap();
export function attach(context, host, adopt) {
    contexts.set(context, { host, adopt });
}
export function contextOf(motion) {
    const context = contexts.get(motion);
    if (!context)
        throw new TypeError(process.env.NODE_ENV !== 'production' ? 'Expected a Web runtime or motion scope.' : joltErrorCode("JXD4HTL"));
    return context;
}
import { errorCode as joltErrorCode } from '../core/error-code.js'
//# sourceMappingURL=context.js.map