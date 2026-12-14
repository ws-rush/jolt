import { type DropOptions } from '../core/drop.js';
import { type ReorderKey, type ReorderMove } from '../core/reorder.js';
import type { DesktopMotion } from './finite.js';
export declare function dropZones(owner: DesktopMotion, options: DropOptions<object>): import("../drop-zones.js").DropZones & {
    dispose: () => void;
};
export declare function reorder<K extends ReorderKey>(owner: DesktopMotion, options: {
    key: K;
    rows(): readonly {
        key: K;
        view: object;
    }[];
    onCommit(move: ReorderMove<K>): void;
    scrollView?: any;
    labels?: {
        moveUp?: string;
        moveDown?: string;
    };
}): {
    moveUp: () => boolean;
    moveDown: () => boolean;
    cancel: () => void;
    dispose(): void;
};
//# sourceMappingURL=appkit-lists.d.ts.map