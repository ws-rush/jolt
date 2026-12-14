import { type Spring, type Tween } from '../transition.js';
import type { SharedLayoutTransition } from './index.js';
import type { Flight } from './native.js';
export declare function timing(input: SharedLayoutTransition | undefined): Spring | Tween;
export declare function tracks(flight: Flight, destination: number[], transition: Spring | Tween, initialVelocity?: Readonly<{
    x: number;
    y: number;
}>): string;
//# sourceMappingURL=timing.d.ts.map