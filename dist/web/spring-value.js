import { springPhysics, springTrajectory } from '../core/spring.js';
import { NumericValue, finite } from './value.js';
export class SpringValueNode extends NumericValue {
    source;
    settings;
    physics;
    delta;
    restSpeed;
    destination;
    trajectory;
    epoch = 0;
    rate = 1;
    held = false;
    active = false;
    unsubscribe;
    unobserveVisibility;
    task = {
        update: (at) => {
            this.advance(at);
            return this.active && !this.held && !this.ended;
        },
    };
    constructor(scheduler, source, options, settings, report, forget) {
        if (source.disposed || source.depth >= 32)
            throw new RangeError(process.env.NODE_ENV !== 'production' ? 'A value graph needs a live source and at most 32 derived/follower levels.' : joltErrorCode("JN4PF35"));
        if (!options || typeof options !== 'object')
            throw new TypeError(process.env.NODE_ENV !== 'production' ? 'Expected spring options.' : joltErrorCode("JJMHHLU"));
        for (const [key, value] of Object.entries(options)) {
            if (![
                'stiffness',
                'damping',
                'mass',
                'bounce',
                'duration',
                'initial',
                'restDelta',
                'restSpeed',
            ].includes(key))
                throw new TypeError(process.env.NODE_ENV !== 'production' ? `Unsupported continuous spring option: ${key}.` : joltErrorCode("J1KZDUZ"));
            if (value !== undefined)
                finite(value, key);
        }
        const physics = springPhysics(options);
        if (physics.stiffness <= 0 ||
            physics.damping < 0 ||
            physics.mass <= 0 ||
            (options.duration !== undefined && options.duration <= 0) ||
            (options.bounce !== undefined && Math.abs(options.bounce) >= 1) ||
            (options.restDelta !== undefined && options.restDelta <= 0) ||
            (options.restSpeed !== undefined && options.restSpeed <= 0) ||
            Object.values(physics).some((v) => !Number.isFinite(v)))
            throw new RangeError(process.env.NODE_ENV !== 'production' ? 'Invalid continuous spring parameters.' : joltErrorCode("JPSRNV2"));
        super(scheduler, options.initial ?? source.get(), report, forget);
        this.source = source;
        this.settings = settings;
        this.physics = physics;
        this.delta = options.restDelta ?? 0.001;
        this.restSpeed = options.restSpeed ?? 0.01;
        this.destination = source.get();
        this.unsubscribe = source.listen(() => this.retarget(), () => this.dispose());
        this.unobserveVisibility = scheduler.observeVisibility(() => {
            this.advance(scheduler.now());
            this.changed();
        });
        this.retarget();
    }
    get moving() {
        return this.active && !this.held && !this.ended;
    }
    get depth() {
        return this.source.depth + 1;
    }
    get paused() {
        return this.held;
    }
    springSample(at) {
        if (!this.trajectory || this.held || this.ended)
            return { position: this.position, velocity: this.speed };
        const elapsed = Math.max(0, at - this.epoch) * this.rate;
        if (elapsed === 0)
            return { position: this.position, velocity: this.speed };
        return {
            position: this.trajectory.position(elapsed),
            velocity: this.trajectory.exactVelocity(elapsed) * this.rate,
        };
    }
    get() {
        return this.springSample(this.scheduler.now()).position;
    }
    getVelocity() {
        return this.ended || this.held || this.scheduler.suspended
            ? 0
            : this.springSample(this.scheduler.now()).velocity;
    }
    advance(at) {
        if (this.ended || this.held || !this.active)
            return;
        const next = this.springSample(at);
        if (Math.abs(next.position - this.destination) <= this.delta &&
            Math.abs(next.velocity) <= this.restSpeed) {
            this.active = false;
            this.trajectory = undefined;
            this.publish(this.destination, 0);
        }
        else
            this.publish(next.position, next.velocity);
    }
    retarget() {
        if (this.ended)
            return;
        const at = this.scheduler.now();
        this.advance(at);
        this.destination = this.source.get();
        if (this.settings().reduced) {
            this.jump();
            return;
        }
        if (this.held)
            return;
        this.rate = this.settings().timeScale;
        this.epoch = at;
        this.trajectory = springTrajectory(this.physics, this.position, this.destination, this.speed / this.rate);
        this.active =
            Math.abs(this.position - this.destination) > this.delta ||
                Math.abs(this.speed) > this.restSpeed;
        if (this.active)
            this.scheduler.add(this.task);
        else {
            this.trajectory = undefined;
            this.publish(this.destination, 0);
            this.scheduler.remove(this.task);
        }
    }
    preferenceChanged() {
        if (!this.ended && this.settings().reduced)
            this.jump();
    }
    pause() {
        this.assert();
        if (this.held)
            return;
        this.advance(this.scheduler.now());
        this.held = true;
        this.scheduler.remove(this.task);
        this.changed();
    }
    play() {
        this.assert();
        if (this.held) {
            this.held = false;
            this.trajectory = undefined;
            this.retarget();
            this.changed();
        }
    }
    stop() {
        this.pause();
        this.speed = 0;
    }
    jump() {
        this.assert();
        this.destination = this.source.get();
        this.trajectory = undefined;
        this.active = false;
        this.scheduler.remove(this.task);
        this.publish(this.destination, 0);
    }
    dispose() {
        if (this.ended)
            return;
        const sampled = this.springSample(this.scheduler.now());
        this.position = sampled.position;
        this.trajectory = undefined;
        this.active = false;
        this.unsubscribe?.();
        this.unobserveVisibility?.();
        this.scheduler.remove(this.task);
        super.dispose();
    }
    springHandle() {
        const node = this;
        return {
            get: () => node.get(),
            getVelocity: () => node.getVelocity(),
            subscribe: (listener) => node.subscribe(listener),
            get disposed() {
                return node.disposed;
            },
            get moving() {
                return node.moving;
            },
            get paused() {
                return node.paused;
            },
            pause: () => node.pause(),
            play: () => node.play(),
            stop: () => node.stop(),
            jump: () => node.jump(),
            dispose: () => node.dispose(),
        };
    }
}
import { errorCode as joltErrorCode } from '../core/error-code.js'
//# sourceMappingURL=spring-value.js.map