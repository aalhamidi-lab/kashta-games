import type { GameView } from "#game/index.ts";

export const atTable = ({ people }: Pick<GameView, "people">) => people.filter(({ isGone }) => !isGone);

export const isAlone = (view: Pick<GameView, "people">) => atTable(view).length === 1;

// what: how many turns the next round will take, or none when everyone plays at once or somebody plays alone.
export const turnsToCome = (view: Pick<GameView, "people" | "isOnePhone">) =>
  view.isOnePhone && !isAlone(view) ? atTable(view).length : 0;
