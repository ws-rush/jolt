import { scrollFeature } from '../scroll-host.js';
import { createSwipeToDismiss, } from '../swipe-dismiss.js';
/** A row that leaves sideways on native scrolling. Its parent becomes the scroller. */
export function swipeToDismiss(motion, row, options = {}) {
    return scrollFeature(motion, (host) => createSwipeToDismiss(row, options, host));
}
//# sourceMappingURL=swipe-to-dismiss.js.map