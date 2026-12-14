import type { DesktopPointerSource, DesktopScrollSource, DesktopRect } from './region.js';
/** Layout slot in parent coordinates, before RenderTransform. */
export declare function layoutFrame(target: object, windows: any): DesktopRect;
export declare function scrollSource(scrollViewer: any): DesktopScrollSource;
export declare function pointerSource(view: any): DesktopPointerSource;
/** XamlRoot is available once the element is attached to the host. */
export declare function observeHostVisibility(element: any, changed: (visible: boolean) => void): () => void;
//# sourceMappingURL=windows-region.d.ts.map