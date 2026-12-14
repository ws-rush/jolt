import type { Transition } from '../core/transition.js';
type Color = string | number;
type Gradient = {
    colors: readonly Color[];
    angle?: number;
};
export declare function gradient(view: any, initial: Gradient): {
    animate(next: Gradient, timing?: Transition): {
        finished: Promise<boolean>;
        pause: () => void;
        play: () => void;
        resume: () => void;
        suspend: () => void;
        stop: () => void;
        dispose: () => void;
    };
    dispose: () => void;
};
export declare function blur(view: any, radius?: number): {
    to(radius: number, timing?: Transition): {
        finished: Promise<boolean>;
        pause: () => void;
        play: () => void;
        resume: () => void;
        suspend: () => void;
        stop: () => void;
        dispose: () => void;
    };
    dispose: () => void;
};
type ShapeOptions = {
    d: string;
    viewBox: readonly [number, number, number, number];
    stroke?: Color;
    fill?: Color;
    strokeWidth?: number;
    strokeStart?: number;
    strokeEnd?: number;
};
export declare function shape(view: any, options: ShapeOptions): {
    animate(next: {
        d?: string;
        strokeStart?: number;
        strokeEnd?: number;
    }, timing?: Transition): {
        finished: Promise<boolean>;
        pause: () => void;
        play: () => void;
        resume: () => void;
        suspend: () => void;
        stop: () => void;
        dispose: () => void;
    };
    dispose: () => void;
};
export declare function drawBatch(view: object, items: readonly ShapeOptions[]): {
    shapes: {
        animate(next: {
            d?: string;
            strokeStart?: number;
            strokeEnd?: number;
        }, timing?: Transition): {
            finished: Promise<boolean>;
            pause: () => void;
            play: () => void;
            resume: () => void;
            suspend: () => void;
            stop: () => void;
            dispose: () => void;
        };
        dispose: () => void;
    }[];
    dispose(): void;
};
type ImageName = 'ripple' | 'distortion' | 'dissolve' | 'liquid';
export declare function imageEffect(view: any, name: ImageName, options?: {
    to?: object;
    radius?: number;
    amplitude?: number;
    duration?: number;
}): {
    animate: (target: number, timing?: Transition) => {
        finished: Promise<boolean>;
        pause: () => void;
        play: () => void;
        resume: () => void;
        suspend: () => void;
        stop: () => void;
        dispose: () => void;
    };
    dispose(): void;
};
export declare const liquid: (view: object, options?: Parameters<typeof imageEffect>[2]) => {
    animate: (target: number, timing?: Transition) => {
        finished: Promise<boolean>;
        pause: () => void;
        play: () => void;
        resume: () => void;
        suspend: () => void;
        stop: () => void;
        dispose: () => void;
    };
    dispose(): void;
};
export {};
//# sourceMappingURL=appkit-surfaces.d.ts.map