import { type SheetSnap, type SheetChangeCause } from '../core/sheet-geometry.js';
import type { DesktopMotion, DesktopAnimation } from './finite.js';
type HeaderOptions = {
    expanded: number;
    minimum: number;
    section?: number;
    rowHeight?: number;
    parallax?: number;
    title?: DesktopMotion;
    toolbar?: DesktopMotion;
};
export declare function scrollHeader(scroll: any, header: any, options: HeaderOptions): {
    readonly progress: number;
    scrollToTop(): void;
    remeasure(next: HeaderOptions): void;
    dispose(): void;
};
export declare function bottomSheet(owner: DesktopMotion, options: {
    handle: object;
    backdrop?: object;
    scrollView?: object;
    snaps: readonly SheetSnap[];
    initial?: SheetSnap;
    dismissible?: boolean;
    onChange?: (snap: SheetSnap | null, cause: SheetChangeCause) => void;
}): {
    snap: (point: SheetSnap | null, cause?: SheetChangeCause, speed?: number) => {
        finished: Promise<boolean>;
        pause: () => void;
        play: () => void;
        resume: () => void;
        suspend: () => void;
        stop: () => void;
        dispose: () => void;
    } | undefined;
    dismiss: () => {
        finished: Promise<boolean>;
        pause: () => void;
        play: () => void;
        resume: () => void;
        suspend: () => void;
        stop: () => void;
        dispose: () => void;
    } | undefined;
    readonly selected: SheetSnap | null;
    dispose(): void;
};
/** Horizontal trackpad scrolling with a native NSEvent phase. The app commits
 * its history only after the outgoing animation completes. */
export declare function interactiveNavigation(owner: DesktopMotion, options: {
    onCommit: () => void;
    threshold?: number;
    direction?: 1 | -1;
    incoming?: DesktopMotion;
}): {
    cancel: () => DesktopAnimation;
    dispose(): void;
};
export {};
//# sourceMappingURL=appkit-containers.d.ts.map