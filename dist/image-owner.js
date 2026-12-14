/** Rendering effects share one image surface; ordinary view transforms stay independent. */
const owners = new WeakMap();
export function ownImage(image, stop) {
    owners.get(image)?.();
    owners.set(image, stop);
    return () => {
        if (owners.get(image) === stop)
            owners.delete(image);
    };
}
//# sourceMappingURL=image-owner.js.map