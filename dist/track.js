import { createTrack as compileTrack } from './core/track.js';
import { isColorProperty } from './core/color.js';
import { reducedMotion, timeScale } from './config.js';
export { instantTrack } from './core/track.js';
/** Resolve native preferences at the boundary; all curve compilation is portable. */
export function createTrack(property, keyframes, transition, velocity) {
    return compileTrack(property, keyframes, transition, velocity, {
        timeScale: timeScale(),
        // Opacity and colors preserve their existing accessibility behavior and do not
        // initialize a native driver just to read a preference they do not use.
        reducedMotion: property !== 'opacity' && !isColorProperty(property) && reducedMotion(),
    });
}
//# sourceMappingURL=track.js.map