import { frameRateTier } from './core/frame-rate.js';
let policy = 'maximum';
export const frameRatePolicy = () => policy;
export function setFrameRatePolicy(next) {
    policy = next;
}
/** The tier a native driver requests for one track, or undefined under the `maximum` policy. */
export function trackFrameRate(view, track) {
    if (policy === 'maximum')
        return undefined;
    const sized = track.property.startsWith('scale') || track.property.startsWith('rotate');
    return frameRateTier(track, sized ? view.getActualSize() : undefined);
}
//# sourceMappingURL=frame-rate.js.map