export { presets } from './core/presets.js';
import { presets } from './core/presets.js';
const customPresets = new Map();
/** Registers a custom preset. Registering it again replaces it for future animations. */
export function definePreset(name, preset) {
    if (Object.hasOwn(presets, name)) {
        throw new Error(process.env.NODE_ENV !== 'production' ? `Preset "${name}" is built in and cannot be replaced.` : joltErrorCode("J3IIOV8"));
    }
    customPresets.set(name, preset);
}
export function getPreset(name) {
    const preset = customPresets.get(name) ??
        (Object.hasOwn(presets, name) ? presets[name] : undefined);
    if (!preset)
        throw new Error(process.env.NODE_ENV !== 'production' ? `Unknown preset "${name}".` : joltErrorCode("JF1T6Y4"));
    return preset;
}
import { errorCode as joltErrorCode } from './core/error-code.js'
//# sourceMappingURL=presets.js.map