export { interactiveModal } from './modal.js';
export type { InteractiveModal, InteractiveModalEvent, InteractiveModalOptions, InteractiveModalState, } from './modal.js';
import { type Frame, type NavigationTransition } from '@nativescript/core';
import { type SharedReturnTarget } from '../shared-navigation/return-target.js';
import { springs, type Spring } from '../transition.js';
export type InteractiveNavigationState = 'ready' | 'animating' | 'idle' | 'dragging' | 'finishing' | 'cancelling' | 'disposed';
export interface InteractiveNavigationEvent {
    state: InteractiveNavigationState;
    outcome?: 'completed' | 'cancelled';
    shared?: {
        status: 'ready' | 'unavailable';
        reason?: string;
    };
    /** Present on finishing/cancelling. Velocity is page widths per second. */
    release?: Readonly<{
        progress: number;
        velocity: number;
    }>;
}
export interface InteractiveNavigationOptions {
    /** Optional stable image/card identity in the two pages. Unsupported pairs use normal page motion. */
    shared?: {
        tag: string;
        maxSnapshotPixels?: number;
        returnTarget?: SharedReturnTarget;
    };
    /** Same physics as Jolt's live springs. Default smooth; settling is bounded at 3 s. */
    spring?: keyof typeof springs | Pick<Spring, 'duration' | 'bounce' | 'stiffness' | 'damping' | 'mass'>;
    /** Synchronous extra gate. Page.enableSwipeBackNavigation is always respected. */
    canBegin?: () => boolean;
    /** Lifecycle only. Finger updates and spring playback stay in Objective-C. */
    onState?: (event: InteractiveNavigationEvent) => void;
}
export interface InteractiveNavigation {
    readonly supported: boolean;
    /** Use for ONE pushed Frame entry. Pass to Frame.navigate or router.push. */
    readonly transition: NavigationTransition | undefined;
    readonly state: InteractiveNavigationState;
    /** Rolls back a held drag. A release already committed to UIKit finishes normally. */
    cancel(): void;
    /** Detaches the gesture; future programmatic back uses UIKit's default transition. */
    dispose(): void;
}
/** Interactive iOS page navigation using Core's existing UINavigationController delegate. */
export declare function interactiveNavigation(frame: Frame, options?: InteractiveNavigationOptions): InteractiveNavigation;
//# sourceMappingURL=index.d.ts.map