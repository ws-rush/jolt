import { trackFrameRate } from '../frame-rate.js';
const ranks = { low: 0, standard: 1, maximum: 2 };
const categories = {
    low: 'REQUESTED_FRAME_RATE_CATEGORY_LOW',
    standard: 'REQUESTED_FRAME_RATE_CATEGORY_NORMAL',
    maximum: 'REQUESTED_FRAME_RATE_CATEGORY_HIGH',
};
const requests = new WeakMap();
function apply(native) {
    const entry = requests.get(native);
    let top;
    for (const tier of entry.tiers.values())
        if (!top || ranks[tier] > ranks[top])
            top = tier;
    const rate = top
        ? (android.view.View[categories[top]] ??
            entry.original)
        : entry.original;
    if (!Object.is(rate, entry.applied))
        native.setRequestedFrameRate(rate);
    entry.applied = rate;
    if (!top)
        requests.delete(native);
}
/**
 * Android 15+: a view asks for the highest tier among its playing tracks, and gets its
 * own request back when the last one ends. Returns the release, or undefined when the
 * policy or the platform leaves the frame rate alone.
 */
export function requestFrameRate(view, track) {
    if (android.os.Build.VERSION.SDK_INT < 35)
        return undefined;
    const native = view.nativeViewProtected;
    if (!native || typeof native.setRequestedFrameRate !== 'function')
        return undefined;
    const tier = trackFrameRate(view, track);
    if (!tier)
        return undefined;
    let entry = requests.get(native);
    if (!entry) {
        const original = native.getRequestedFrameRate();
        requests.set(native, (entry = { original, applied: original, tiers: new Map() }));
    }
    const key = {};
    entry.tiers.set(key, tier);
    apply(native);
    return () => {
        const current = requests.get(native);
        if (current?.tiers.delete(key))
            apply(native);
    };
}
/** Wraps `play` so each animation holds its frame-rate request until it ends or stops. */
export function withFrameRates(driver) {
    const play = driver.play;
    driver.play = (view, track, startedAt, onEnd) => {
        const release = requestFrameRate(view, track);
        if (!release)
            return play.call(driver, view, track, startedAt, onEnd);
        const handle = play.call(driver, view, track, startedAt, (finished) => {
            release();
            onEnd(finished);
        });
        const cancel = handle.cancel;
        handle.cancel = () => {
            release();
            cancel.call(handle);
        };
        return handle;
    };
    return driver;
}
//# sourceMappingURL=android-frame-rate.js.map