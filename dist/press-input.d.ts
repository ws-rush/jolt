import { type EventData, type View } from '@nativescript/core';
/** Keep feedback input observational: NativeScript's iOS touch recognizer also
 * forwards touches to UIView, which can dispatch UIButton actions twice. */
export declare function pressInput(view: View, change: (event: EventData) => void): () => void;
//# sourceMappingURL=press-input.d.ts.map