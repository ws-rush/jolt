export function mixFrame(a, b, t) {
    return {
        path: {
            ...a.path,
            points: a.path.points.map((p, i) => p + (b.path.points[i] - p) * t),
        },
        start: Math.max(0, Math.min(1, a.start + (b.start - a.start) * t)),
        end: Math.max(0, Math.min(1, a.end + (b.end - a.end) * t)),
    };
}
//# sourceMappingURL=types.js.map