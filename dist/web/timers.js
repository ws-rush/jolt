/** Boundary timers use the context clock and suspend while the document is hidden. */
export class ContextTimers {
    view;
    now;
    hidden;
    entries = new Set();
    constructor(view, now, hidden) {
        this.view = view;
        this.now = now;
        this.hidden = hidden;
    }
    get size() {
        return this.entries.size;
    }
    after(ms, callback) {
        if (!Number.isFinite(ms))
            return () => { };
        const entry = {
            at: this.now() + Math.max(0, ms),
            callback,
            id: undefined,
        };
        this.entries.add(entry);
        this.schedule(entry);
        return () => {
            this.view.clearTimeout(entry.id);
            this.entries.delete(entry);
        };
    }
    schedule(entry) {
        this.view.clearTimeout(entry.id);
        entry.id = undefined;
        if (this.hidden() || !this.entries.has(entry))
            return;
        entry.id = this.view.setTimeout(() => {
            entry.id = undefined;
            if (!this.entries.has(entry))
                return;
            if (this.now() < entry.at) {
                this.schedule(entry);
                return;
            }
            this.entries.delete(entry);
            entry.callback();
        }, Math.min(2_147_483_647, Math.max(0, entry.at - this.now())));
    }
    visibilityChanged() {
        for (const entry of this.entries)
            this.schedule(entry);
    }
    dispose() {
        for (const entry of this.entries)
            this.view.clearTimeout(entry.id);
        this.entries.clear();
    }
}
//# sourceMappingURL=timers.js.map