import type { View } from '@nativescript/core';
/**
 * NativeScript caches whether its JS transform is nonidentity. Interactive native
 * playback can move the actual model while that cached destination is identity.
 * Let Core reset/restore the real transform when it next assigns a layout frame.
 * This hook belongs only to the opted-in instance and only while tracks own it.
 */
export declare function retainInteractiveLayout(view: View): () => void;
//# sourceMappingURL=ios-layout.d.ts.map