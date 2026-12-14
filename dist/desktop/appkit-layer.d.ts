import type { NativeChannel } from './finite.js';
export declare const layerProperties: readonly ['backgroundColor', 'borderColor', 'color', 'borderRadius', 'borderWidth', 'shadowOffsetX', 'shadowOffsetY', 'shadowOpacity', 'shadowRadius', 'rotateX', 'rotateY'];
export type LayerProperty = (typeof layerProperties)[number];
export declare function nativeColor(argb: number): any;
export declare function packed(color: any): number;
export declare function appKitLayerChannel(view: any, key: LayerProperty): NativeChannel;
//# sourceMappingURL=appkit-layer.d.ts.map