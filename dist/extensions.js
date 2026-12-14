/** What fullEngine() adds to the core animate(). */
export const extensions = {};
export function needsEngine(feature) {
    throw new TypeError(process.env.NODE_ENV !== 'production' ? `${feature} runs on the full engine. Call fullEngine() from @rafaelaugusto/jolt/engine first.` : joltErrorCode("J84648I"));
}
export const decorations = (property) => extensions.decorations ?? needsEngine(`Animating ${property}`);
import { errorCode as joltErrorCode } from './core/error-code.js'
//# sourceMappingURL=extensions.js.map