import { type Frame, type NavigationTransition } from '@nativescript/core';
import { springs, type Spring } from '../transition.js';
import { type SharedReturnTarget } from './return-target.js';
import { type SharedNavigationResult } from './index.js';
export interface SharedNavigationRouteOptions {
    animated?: boolean;
    transition?: NavigationTransition;
}
export interface SharedNavigationEntryEvent {
    state: 'ready' | 'opening' | 'idle' | 'tracking' | 'finishing' | 'cancelling' | 'committing' | 'disposed';
    shared?: {
        status: 'ready' | 'unavailable';
        reason?: string;
    };
    outcome?: 'completed' | 'cancelled';
    release?: Readonly<{
        progress: number;
        velocity: number;
    }>;
}
export interface SharedNavigationEntryOptions {
    tag: string;
    returnTarget?: SharedReturnTarget;
    /** Gate iOS edge start and Android back commitment when another interaction owns the image. */
    canBegin?: () => boolean;
    /** Route owner. Map a rejected router navigation to false. Called once per committed back. */
    back(options: SharedNavigationRouteOptions): boolean | void | Promise<boolean | void>;
    spring?: keyof typeof springs | Pick<Spring, 'duration' | 'bounce' | 'stiffness' | 'damping' | 'mass'>;
    maxSnapshotPixels?: number;
    navigationTimeout?: number;
    onState?: (event: SharedNavigationEntryEvent) => void;
}
export interface SharedNavigationEntry {
    readonly state: SharedNavigationEntryEvent['state'];
    /** A single push. Repeated calls reject without invoking their route. */
    open(navigate: (options: SharedNavigationRouteOptions) => unknown): Promise<SharedNavigationResult>;
    /** A request during entry is serialized until entry completes. Repeated requests coalesce. */
    back(): void;
    /** Return from a held image pose. Capture precedes routing; rejection leaves the entry usable. */
    returnToSource(options?: {
        velocity?: Readonly<{
            x: number;
            y: number;
        }>;
    }): Promise<SharedNavigationResult>;
    cancel(): void;
    dispose(): void;
}
/** One stable image/card entry. Routes stay with Frame/router; native back owns shared presentation. */
export declare function sharedNavigationEntry(frame: Frame, options: SharedNavigationEntryOptions): SharedNavigationEntry;
//# sourceMappingURL=entry.d.ts.map