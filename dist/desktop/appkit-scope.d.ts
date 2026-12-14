import type { DesktopMotion, DesktopValues, DesktopTransition } from './finite.js';
interface Scoped {
    dispose(): void;
    holdActivity?(): () => void;
}
export declare function motionScope(view?: object): {
    own<T extends Scoped>(resource: T): T;
    suspend(): void;
    resume(): void;
    dispose(): void;
};
export declare function motionStates<Name extends string>(states: Record<Name, readonly {
    owner: DesktopMotion;
    values: DesktopValues;
    transition?: DesktopTransition;
}[]>): {
    set(name: Name): {
        finished: Promise<boolean>;
        readonly paused: boolean;
        pause: () => void;
        suspend: () => void;
        play: () => void;
        resume: () => void;
        cancel: () => void;
        stop: () => void;
    };
    dispose(): void;
};
import { type MotionBehavior, type MotionBehaviorsOptions } from '../core/motion-behaviors.js';
export declare function motionBehaviors<const D extends Record<string, MotionBehavior<ReturnType<typeof motionScope>>>>(view: object, definitions: D, options?: MotionBehaviorsOptions<Extract<keyof D, string>>): import("../motion-behaviors.js").MotionBehaviors<Extract<keyof D, string>>;
export {};
//# sourceMappingURL=appkit-scope.d.ts.map