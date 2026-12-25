import type { ClueView } from "#game/index.ts";

// what: the answer, with the greeting that is due to a prophet, once it is out.
export const prophetName = ({ right, options }: Pick<ClueView, "right" | "options">) =>
  right === null ? null : `${options[right] ?? ""} عليه السلام`;
