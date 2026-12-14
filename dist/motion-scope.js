import { renderActivity } from './render-activity.js';
import { pointerFollow } from './pointer.js';
import { animate, decay } from './animate.js';
import { press } from './press.js';
import { drag } from './drag.js';
import { dropZones } from './drop-zones.js';
import { gradient } from './gradient.js';
import { haptic, hapticBackend } from './haptics.js';
import { viewportEnter } from './viewport.js';
import { animateLayout } from './layout.js';
import { animateSize } from './size.js';
import { sequence, timeline } from './sequence.js';
import { motionStates, } from './motion-states.js';
import { scopeOwnership, } from './scope-ownership.js';
/** Framework-independent ownership with automatic app background suspension. */
export function motionScope() {
    const [owned, startOwned, assertAlive, assertActive] = scopeOwnership();
    const features = {
        renderActivity: (adapter) => scope.resource(() => renderActivity(adapter)),
        pointerFollow: (target, options) => scope.resource(() => pointerFollow(target, options)),
        viewportEnter: (targets, animation, options) => scope.resource(() => viewportEnter(targets, animation, options)),
        haptic(style, options) {
            assertAlive();
            return scope.suspended
                ? { backend: hapticBackend(), status: 'blocked' }
                : haptic(style, options);
        },
        animateLayout(container, changeOrOptions, options) {
            return startOwned(() => typeof changeOrOptions === 'function'
                ? animateLayout(container, changeOrOptions, options)
                : animateLayout(container, changeOrOptions));
        },
        animate: ((target, animation, options) => startOwned(() => animate(target, animation, options))),
        animateSize(target, dimensions, changeOrOptions, options) {
            return startOwned(() => typeof changeOrOptions === 'function'
                ? animateSize(target, dimensions, changeOrOptions, options)
                : animateSize(target, dimensions, changeOrOptions));
        },
        decay(target, velocity, options) {
            return startOwned(() => decay(target, velocity, options));
        },
        timeline(steps) {
            return startOwned(() => timeline(steps));
        },
        sequence(steps) {
            return startOwned(() => sequence(steps));
        },
        press(target, pressed, options) {
            return scope.use(() => press(target, pressed, options));
        },
        drag(target, options) {
            return startOwned(() => drag(target, options));
        },
        dropZones(target, options) {
            return startOwned(() => dropZones(target, options));
        },
        gradient(target, options) {
            assertActive();
            const made = gradient(target, options);
            scope.add({
                get paused() {
                    return made.suspended;
                },
                pause: () => made.suspend(),
                play: () => made.resume(),
                dispose: () => made.remove(),
            });
            return made;
        },
        states(targets, definitions, options) {
            return startOwned(() => motionStates(targets, definitions, options));
        },
    };
    const scope = Object.assign(owned, features);
    return scope;
}
//# sourceMappingURL=motion-scope.js.map