import { createCarousel } from '../carousel.js';
import { scrollFeature } from '../scroll-host.js';
/**
 * A carousel on the browser's own scrolling and snap points. Slide effects run on a
 * scroll timeline where the browser has one. Runs on the core, without the engine.
 */
export function carousel(motion, scroller, options = {}) {
    return scrollFeature(motion, (host) => createCarousel(scroller, options, host));
}
//# sourceMappingURL=carousel.js.map