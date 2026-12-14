import type { Label } from '@nativescript/core';
/** Reports text, formatted text and style changes of a Label until the returned function is called. */
export declare function watchLabel(view: Label, onChange: () => void): () => void;
/** A CAAnimationDelegate that reports when its animation stops. Release it with `forgetCompletion`. */
export declare function completion(callback: (finished: boolean) => void): NSObject & CAAnimationDelegate;
export declare function forgetCompletion(delegate: NSObject): void;
//# sourceMappingURL=label.d.ts.map