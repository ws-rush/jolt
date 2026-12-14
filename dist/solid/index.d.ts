import { type Accessor } from 'solid-js';
import { type AnimateValue, type PressValue } from '../frameworks/native-binding.js';
import type { Target } from '../types.js';
export type { AnimateValue, PressValue } from '../frameworks/native-binding.js';
/** Solid Native directive: `use:animate={value}` on a DOMiNATIVE NativeScript view. */
export declare function animate(node: Target, value: Accessor<AnimateValue | undefined>): void;
/** Solid Native directive: `use:press={value}`. */
export declare function press(node: Target, value: Accessor<PressValue | undefined>): void;
//# sourceMappingURL=index.d.ts.map