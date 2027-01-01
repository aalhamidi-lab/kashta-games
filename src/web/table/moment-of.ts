import type { GameView } from "#game/index.ts";

// what: a name for the moment the game is at. A new one means that something new is being counted on the page.
export const momentOf = ({ stage }: GameView) => {
  if (stage === null) return "";
  if (stage.kind === "round") return `${stage.ask.id} ${stage.ask.endsAt} ${stage.ask.nextAt ?? ""}`;
  return "endsAt" in stage ? `${stage.kind} ${stage.endsAt ?? ""}` : stage.kind;
};
