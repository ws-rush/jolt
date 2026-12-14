import type { Transition } from '../core/transition.js';
/** Apply a scalar interpolation on the window's display clock. */
export declare function parameter(view: object, from: number, to: number, apply: (n: number) => void, timing?: Transition): {
    finished: Promise<boolean>;
    pause: () => void;
    play: () => void;
    resume: () => void;
    suspend: () => void;
    stop: () => void;
    dispose: () => void;
};
export declare function animateSize(view: any, size: {
    width: number;
    height: number;
}, timing?: Transition): {
    finished: Promise<boolean>;
    pause: () => void;
    play: () => void;
    resume: () => void;
    suspend: () => void;
    stop: () => void;
    dispose: () => void;
};
/** One reversible presentation copy in a single window; no scaling on live text. */
export declare function sharedElement(source: any, destination: any): {
    present: (t?: Transition) => {
        finished: Promise<boolean>;
        pause: () => void;
        play: () => void;
        resume: () => void;
        suspend: () => void;
        stop: () => void;
        dispose: () => void;
    };
    dismiss: (t?: Transition) => {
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
export interface RowChanges {
    remove?: readonly number[];
    insert?: readonly number[];
    move?: readonly {
        from: number;
        to: number;
    }[];
}
export declare function tableChanges(table: any, changes: RowChanges, updateModel: () => void): void;
export declare function collectionChanges(collection: any, changes: RowChanges, updateModel: () => void, section?: number): Promise<boolean>;
//# sourceMappingURL=appkit-layout.d.ts.map