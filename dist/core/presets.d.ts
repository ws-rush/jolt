export declare const presets: {
    fadeIn: {
        keyframes: {
            opacity: number[];
        };
        transition: {
            readonly duration: 300;
            readonly ease: "easeOut";
        };
    };
    fadeInUp: {
        keyframes: {
            opacity: number[];
            y: number[];
        };
        transition: {
            opacity: {
                readonly duration: 300;
                readonly ease: "easeOut";
            };
            type: "spring";
            duration: 500;
            bounce: 0;
        };
    };
    fadeInDown: {
        keyframes: {
            opacity: number[];
            y: number[];
        };
        transition: {
            opacity: {
                readonly duration: 300;
                readonly ease: "easeOut";
            };
            type: "spring";
            duration: 500;
            bounce: 0;
        };
    };
    fadeInLeft: {
        keyframes: {
            opacity: number[];
            x: number[];
        };
        transition: {
            opacity: {
                readonly duration: 300;
                readonly ease: "easeOut";
            };
            type: "spring";
            duration: 500;
            bounce: 0;
        };
    };
    fadeInRight: {
        keyframes: {
            opacity: number[];
            x: number[];
        };
        transition: {
            opacity: {
                readonly duration: 300;
                readonly ease: "easeOut";
            };
            type: "spring";
            duration: 500;
            bounce: 0;
        };
    };
    zoomIn: {
        keyframes: {
            opacity: number[];
            scale: number[];
        };
        transition: {
            opacity: {
                readonly duration: 300;
                readonly ease: "easeOut";
            };
            type: "spring";
            duration: 500;
            bounce: 0;
        };
    };
    popIn: {
        keyframes: {
            opacity: number[];
            scale: number[];
        };
        transition: {
            type: "spring";
            duration: number;
            bounce: number;
            opacity: {
                duration: number;
            };
        };
    };
    flipInX: {
        keyframes: {
            opacity: number[];
            rotateX: number[];
        };
        transition: {
            type: "spring";
            duration: number;
            bounce: number;
            opacity: {
                duration: number;
            };
        };
    };
    flipInY: {
        keyframes: {
            opacity: number[];
            rotateY: number[];
        };
        transition: {
            type: "spring";
            duration: number;
            bounce: number;
            opacity: {
                duration: number;
            };
        };
    };
    fadeOut: {
        keyframes: {
            opacity: number;
        };
        transition: {
            readonly duration: 200;
            readonly ease: "easeIn";
        };
    };
    fadeOutUp: {
        keyframes: {
            opacity: number;
            y: number;
        };
        transition: {
            readonly duration: 200;
            readonly ease: "easeIn";
        };
    };
    fadeOutDown: {
        keyframes: {
            opacity: number;
            y: number;
        };
        transition: {
            readonly duration: 200;
            readonly ease: "easeIn";
        };
    };
    fadeOutLeft: {
        keyframes: {
            opacity: number;
            x: number;
        };
        transition: {
            readonly duration: 200;
            readonly ease: "easeIn";
        };
    };
    fadeOutRight: {
        keyframes: {
            opacity: number;
            x: number;
        };
        transition: {
            readonly duration: 200;
            readonly ease: "easeIn";
        };
    };
    zoomOut: {
        keyframes: {
            opacity: number;
            scale: number;
        };
        transition: {
            readonly duration: 200;
            readonly ease: "easeIn";
        };
    };
    popOut: {
        keyframes: {
            opacity: number;
            scale: (number | null)[];
        };
        transition: {
            duration: number;
            ease: ["easeOut", "easeIn"];
            times: number[];
            opacity: {
                duration: number;
                ease: "easeIn";
            };
        };
    };
    pulse: {
        keyframes: {
            scale: number[];
        };
        transition: {
            duration: number;
            ease: "easeInOut";
            relative: true;
        };
    };
    bounce: {
        keyframes: {
            y: number[];
        };
        transition: {
            duration: number;
            relative: true;
            times: number[];
            ease: ["easeOut", "easeIn", "easeOut", "easeIn"];
        };
    };
    shake: {
        keyframes: {
            x: number[];
        };
        transition: {
            duration: number;
            ease: "easeInOut";
            relative: true;
        };
    };
    wiggle: {
        keyframes: {
            rotate: number[];
        };
        transition: {
            duration: number;
            ease: "easeInOut";
            relative: true;
        };
    };
    heartbeat: {
        keyframes: {
            scale: number[];
        };
        transition: {
            duration: number;
            relative: true;
            times: number[];
            ease: "easeInOut";
        };
    };
    jelly: {
        keyframes: {
            scaleX: number[];
            scaleY: number[];
        };
        transition: {
            duration: number;
            relative: true;
            times: number[];
            ease: "easeInOut";
        };
    };
    flash: {
        keyframes: {
            opacity: number[];
        };
        transition: {
            duration: number;
            ease: "easeInOut";
            relative: true;
        };
    };
    tada: {
        keyframes: {
            scale: number[];
            rotate: number[];
        };
        transition: {
            duration: number;
            ease: "easeInOut";
            relative: true;
        };
    };
    spin: {
        keyframes: {
            rotate: number[];
        };
        transition: {
            duration: number;
            ease: "linear";
            relative: true;
        };
    };
};
//# sourceMappingURL=presets.d.ts.map