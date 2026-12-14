import { type View } from '@nativescript/core';
export interface Flight {
    prepareExit?(): void;
    hideTarget?(view: View): boolean;
    releaseTargets?(): void;
    pixels(): number;
    state(): string;
    prepare(view: View, image: boolean, radius: number, budget: number): string | null;
    holdPage?(page: View, budget: number): boolean;
    fade?(duration: number, complete: (finished: boolean) => void): void;
    freeze(budget: number): boolean;
    play(tracks: string, complete: (finished: boolean) => void): void;
    dispose(): void;
}
export declare function capture(view: View, image: boolean, radius: number, budget: number): Flight | undefined;
/** Static decoded Image content; native crop coordinates animate with the moving clip. */
export declare function captureNavigationImage(view: View, radius: number, budget: number, clipped?: boolean): Flight | undefined;
//# sourceMappingURL=native.d.ts.map