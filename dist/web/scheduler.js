/** One clock per context. Hidden time is excluded; no fixed refresh-rate step. */
export class FrameScheduler {
    host;
    tasks = new Set();
    frame;
    hiddenAt;
    offset = 0;
    ended = false;
    visibilityListeners = new Set();
    frames = 0;
    constructor(host) {
        this.host = host;
    }
    now() {
        return (this.hiddenAt ?? this.host.now()) - this.offset;
    }
    get pending() {
        return this.frame !== undefined;
    }
    get size() {
        return this.tasks.size;
    }
    get suspended() {
        return this.hiddenAt !== undefined;
    }
    observeVisibility(listener) {
        this.visibilityListeners.add(listener);
        return () => {
            this.visibilityListeners.delete(listener);
        };
    }
    add(task) {
        if (this.ended)
            return;
        this.tasks.add(task);
        this.schedule();
    }
    remove(task) {
        this.tasks.delete(task);
        this.cancelIdle();
    }
    hidden(hidden) {
        if (this.ended || hidden === (this.hiddenAt !== undefined))
            return;
        if (hidden) {
            this.hiddenAt = this.host.now();
            if (this.frame !== undefined)
                this.host.cancel(this.frame);
            this.frame = undefined;
        }
        else {
            this.offset += this.host.now() - this.hiddenAt;
            this.hiddenAt = undefined;
            this.schedule();
        }
        for (const listener of [...this.visibilityListeners])
            if (!this.ended && this.visibilityListeners.has(listener))
                listener();
    }
    cancelIdle() {
        if (!this.tasks.size && this.frame !== undefined) {
            this.host.cancel(this.frame);
            this.frame = undefined;
        }
    }
    schedule() {
        if (this.ended ||
            this.hiddenAt !== undefined ||
            this.frame !== undefined ||
            !this.tasks.size)
            return;
        this.frame = this.host.request(this.flush);
    }
    flush = (timestamp) => {
        this.frame = undefined;
        if (this.ended || this.hiddenAt !== undefined)
            return;
        this.frames++;
        // Keep membership until each update: a read can cancel another task safely.
        const batch = [...this.tasks];
        const failed = new Set();
        const time = timestamp - this.offset;
        const invoke = (task, action) => {
            try {
                action?.();
            }
            catch (error) {
                failed.add(task);
                this.tasks.delete(task);
                this.host.error(error);
            }
        };
        for (const task of batch)
            if (this.tasks.has(task))
                invoke(task, () => task.read?.(time));
        const writes = [];
        for (const task of batch) {
            if (!this.tasks.delete(task) || failed.has(task))
                continue;
            invoke(task, () => {
                if (task.update?.(time) && !this.ended)
                    this.tasks.add(task);
                writes.push(task);
            });
        }
        for (const task of writes)
            if (!failed.has(task) && !this.ended)
                invoke(task, () => task.write?.(time));
        this.cancelIdle();
        this.schedule();
    };
    dispose() {
        this.ended = true;
        this.visibilityListeners.clear();
        this.tasks.clear();
        this.cancelIdle();
    }
}
//# sourceMappingURL=scheduler.js.map