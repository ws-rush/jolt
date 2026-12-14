import { type EffectHost } from './effect.js';
export declare function imageTarget(target: HTMLImageElement, host: EffectHost): import("./effect.js").Realm;
export declare function svgNode<K extends keyof SVGElementTagNameMap>(document: Document, tag: K, attributes?: Record<string, string | number>): SVGElementTagNameMap[K];
/** Filter input stays the original image: no DOM clone, layout change or hit target. */
export declare class ImageSurface {
    readonly target: HTMLImageElement;
    readonly host: EffectHost;
    readonly svg: SVGSVGElement;
    readonly filter: SVGFilterElement;
    private styles;
    private off;
    private source;
    private srcset;
    private src;
    private sizes;
    private observer?;
    private base;
    private ended;
    frames: number;
    constructor(target: HTMLImageElement, host: EffectHost, stop: () => void);
    apply(enabled?: boolean): void;
    valid(): boolean;
    dispose(): void;
}
export declare function imageFallback(target: HTMLImageElement, host: EffectHost): string | undefined;
/** A small raster displacement field, bounded independently of source dimensions. */
export declare class DisplacementMap {
    readonly surface: ImageSurface;
    private canvas;
    private context;
    private data;
    private input;
    private displacement;
    readonly size = 48;
    constructor(surface: ImageSurface);
    paint(displace: (x: number, y: number, index: number) => readonly [number, number], enabled?: boolean): void;
}
//# sourceMappingURL=image-surface.d.ts.map