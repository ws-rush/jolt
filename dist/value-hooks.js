export const valueHooks = {};
/** Whether a value is a Jolt motion value or mapping; none exist until the value module loads. */
export const isValue = (value) => {
    const derived = valueHooks.current?.derived;
    return !!derived && value instanceof derived;
};
//# sourceMappingURL=value-hooks.js.map