import { call, use } from '../engine.js';
import { symbolEffect as symbolEffectInSymbolEffect } from '../features/symbol-effect.js';
export function symbolEffect(motion, ...args) {
    return use(motion, (runtime) => call(symbolEffectInSymbolEffect, runtime, args));
}
//# sourceMappingURL=symbol-effect.js.map