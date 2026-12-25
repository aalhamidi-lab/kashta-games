import type { AskView } from "#game/index.ts";

// what: when the count to a question ends. People say how sure they are before the question itself is out.
export const startOf = (ask: AskView) => (ask.kind === "sure" ? ask.choosesAt : ask.opensAt);
