import { Image, type Page, type View } from '@nativescript/core';
export declare function find(page: Page | undefined, tag: string, attachedOnly?: boolean): View[];
export declare const radius: (view: View) => number;
export declare function supportedImage(view: View): view is Image;
export declare function assertTag(tag: unknown): void;
export declare function assertNavigate(fn: unknown): void;
export declare function assertBudget(value: number): void;
export declare function assertVelocity(velocity: Readonly<{
    x: number;
    y: number;
}> | undefined): void;
//# sourceMappingURL=targets.d.ts.map