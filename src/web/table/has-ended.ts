import type { StageView } from "#game/index.ts";

// what: whether the stage shows how it all ended, with the points of everyone. A single talk never does.
export const hasEnded = (stage: StageView | null) => {
  switch (stage?.kind) {
    case "round":
      return stage.isOver;
    case "titles":
      return stage.isOut;
    case "closing":
      return true;
    case "outsider":
      return stage.step === "done";
    case "taboo":
    case "bomb":
    case "bluff":
    case "funny":
    case "tale":
    case "sketch":
    case "dial":
      return stage.step === "over";
    default:
      return false;
  }
};
