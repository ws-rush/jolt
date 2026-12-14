import { type TextGrouping } from '../core/text-pieces.js';
import { type GradientTextDefinition } from '../core/gradient-text.js';
export declare function animateText(field: any, options?: {
    by?: TextGrouping;
    duration?: number;
    stagger?: number;
    delay?: number;
    y?: number;
}): {
    finished: Promise<boolean>;
    pause: () => void;
    play: () => void;
    resume: () => void;
    suspend: () => void;
    stop: () => void;
    dispose: () => void;
    replay: () => /*elided*/ any;
};
export declare function rollTo(field: any, target: number | string, options?: {
    duration?: number;
    direction?: 'up' | 'down' | 'auto';
    format?: (n: number) => string;
}): {
    finished: Promise<boolean>;
    pause: () => void;
    play: () => void;
    resume: () => void;
    suspend: () => void;
    snapshot: () => {
        slot: number;
        text: string;
        x: number;
        y: number;
        width: any;
    }[];
    stop: () => void;
    dispose: () => void;
};
export declare function appKitARGB(color: string | number): number;
export declare function gradientText(field: any, options: GradientTextDefinition<number | string>): {
    sheen: (duration?: number) => {
        finished: Promise<boolean>;
        pause: () => void;
        play: () => void;
        resume: () => void;
        suspend: () => void;
        stop: () => void;
        dispose: () => void;
    };
    stop: () => void;
    dispose: () => void;
};
//# sourceMappingURL=appkit-text.d.ts.map