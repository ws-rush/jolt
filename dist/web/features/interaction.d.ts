import type { MotionDocument } from '../../core/description.js';
import { type WebInteractionOptions, type WebInteractionGraph } from '../interaction-graph.js';
import type { WebRuntime } from '../runtime.js';
export declare function interaction(runtime: WebRuntime, document: MotionDocument, name: string, elements: Readonly<Record<string, HTMLElement>>, options?: WebInteractionOptions): WebInteractionGraph;
//# sourceMappingURL=interaction.d.ts.map