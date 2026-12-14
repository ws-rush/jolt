export class ReturnScope {
    signal;
    abort;
    constructor() {
        let aborted = false;
        const listeners = new Set();
        this.signal = {
            get aborted() {
                return aborted;
            },
            addEventListener(_type, listener) {
                if (!aborted)
                    listeners.add(listener);
            },
            removeEventListener(_type, listener) {
                listeners.delete(listener);
            },
        };
        this.abort = () => {
            if (aborted)
                return;
            aborted = true;
            const copy = [...listeners];
            listeners.clear();
            for (const listener of copy)
                try {
                    listener();
                }
                catch {
                    /* Observers cannot prevent cleanup. */
                }
        };
    }
}
//# sourceMappingURL=return-signal.js.map