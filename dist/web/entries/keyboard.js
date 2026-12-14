import { call, use } from '../engine.js';
import { onKeyboard as onKeyboardInKeyboard, followKeyboard as followKeyboardInKeyboard, } from '../features/keyboard.js';
export function onKeyboard(motion, ...args) {
    return use(motion, (runtime) => call(onKeyboardInKeyboard, runtime, args));
}
export function followKeyboard(motion, ...args) {
    return use(motion, (runtime) => call(followKeyboardInKeyboard, runtime, args));
}
//# sourceMappingURL=keyboard.js.map