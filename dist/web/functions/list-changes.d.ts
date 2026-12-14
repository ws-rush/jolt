import type { WebMotion } from '../context.js';
import type { ListChanges } from '../../core/list-changes.js';
import type { ReorderKey } from '../../core/reorder.js';
import type { WebListChangesOptions } from '../list-changes.js';
export declare function listChanges<T, K extends ReorderKey = ReorderKey>(motion: WebMotion, container: HTMLElement, options: WebListChangesOptions<T, K>): ListChanges<T>;
//# sourceMappingURL=list-changes.d.ts.map