import { type PlaybackAnimation, type PlaybackCommand } from './playback.js';
/** A sampled resource's control clock. Native sinks play frames; JS runs only at boundaries. */
export declare class TimedAnimation implements PlaybackAnimation {
    readonly duration: number;
    private readonly arrival;
    private readonly update;
    private readonly finish;
    readonly finished: Promise<boolean>;
    private resolve;
    private arrive;
    private readonly clock;
    private readonly notifyPlayback;
    private readonly listeners;
    private cancelEnd?;
    private cancelArrival?;
    private _paused;
    private settled;
    private completed;
    private arrived;
    private active;
    constructor(duration: number, arrival: number, update: (time: number, paused: boolean, command: PlaybackCommand) => void, finish: (completed: boolean) => void);
    get time(): number;
    get paused(): boolean;
    get done(): boolean;
    get progress(): number;
    set progress(value: number);
    start(): void;
    pause(): void;
    play(): void;
    seekTime(time: number): void;
    stop(): void;
    then<A = boolean, B = never>(onfulfilled?: ((value: boolean) => A | PromiseLike<A>) | null, onrejected?: ((reason: unknown) => B | PromiseLike<B>) | null): Promise<A | B>;
    private notify;
    private cancelTimers;
    private schedule;
    private settle;
}
//# sourceMappingURL=timed-animation.d.ts.map