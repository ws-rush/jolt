import type { DesktopRect, DesktopScrollSource, DesktopPointerSource } from './region.js';
/** Frame in the native superview's layout coordinates, before layer transforms. */
export declare const layoutFrame: (view: object) => DesktopRect;
export declare function scrollSource(scrollView: any): DesktopScrollSource;
export declare function watchViewWindow(view: any, changed: () => void): () => void;
export declare function pointerSource(view: any): DesktopPointerSource;
//# sourceMappingURL=appkit-region.d.ts.map