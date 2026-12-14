import type { ListChanges } from '../../core/list-changes.js';
import type { ReorderKey } from '../../core/reorder.js';
import { type WebListChangesOptions } from '../list-changes.js';
import { type WebRuntime } from '../runtime.js';
export declare function listChanges<T, K extends ReorderKey = ReorderKey>(runtime: WebRuntime, container: HTMLElement, options: WebListChangesOptions<T, K>): ListChanges<T>;
//# sourceMappingURL=list-changes.d.ts.map