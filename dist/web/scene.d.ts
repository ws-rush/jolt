import type { Keyframes, AnimateOptions, SpringName } from './types.js';
import type { WebMotionValue } from './value.js';
interface Timing {
    at?: number;
    transition?: AnimateOptions | SpringName;
    layer?: string;
}
export type WebSeekableStep = (Timing & {
    target: HTMLElement;
    keyframes: Keyframes;
}) | (Timing & {
    value: WebMotionValue;
    keyframes: readonly number[];
}) | {
    at?: number;
    steps: readonly WebSeekableStep[];
};
export interface WebSceneOptions {
    paused?: boolean;
}
export type SceneLeaf = Exclude<WebSeekableStep, {
    steps: readonly WebSeekableStep[];
}> & {
    at: number;
};
export declare function sceneSteps(steps: readonly WebSeekableStep[], options: WebSceneOptions): SceneLeaf[];
export {};
//# sourceMappingURL=scene.d.ts.map