// what: whether whoever holds this device has asked it to move less.
export const wantsCalm = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;
