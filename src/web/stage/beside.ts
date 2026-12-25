import type { AskView } from "#game/index.ts";

// what: where what is played stands beside its question on a phone held sideways, with the result under the question.
export const BESIDE: ReadonlySet<AskView["kind"]> = new Set(["globe", "search", "clue"]);
