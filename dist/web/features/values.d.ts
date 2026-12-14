import type { OwnedBinding } from '../interaction.js';
import type { WebRuntime } from '../runtime.js';
import type { WebReadableValue, WebValueHandle, NumericValue, WebBindings, WebBinding } from '../value.js';
export * from '../value-system.js';
export declare function valueHandle<T extends WebValueHandle>(runtime: WebRuntime, node: NumericValue, handle: T): T & WebReadableValue;
export declare function bind(runtime: WebRuntime, target: HTMLElement, values: WebBindings): WebBinding;
export declare function bindInLayer(runtime: WebRuntime, target: HTMLElement, values: WebBindings, layer?: string): OwnedBinding;
//# sourceMappingURL=values.d.ts.map