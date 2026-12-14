import { type WebLayoutOptions, LayoutOperation } from '../layout.js';
import { type WebRuntime, type Surface } from '../runtime.js';
import { type SpringName } from '../types.js';
export declare function animateLayout(runtime: WebRuntime, container: HTMLElement, changeOrOptions?: (() => void) | WebLayoutOptions | SpringName, options?: WebLayoutOptions | SpringName): LayoutOperation;
export declare function layoutBasis(surface: Surface): DOMMatrix;
//# sourceMappingURL=layout.d.ts.map