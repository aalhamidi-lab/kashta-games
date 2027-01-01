import { useCallback } from "react";

import type { ClosingView } from "#game/index.ts";
import { OPENS_MS } from "#web/stage/closing/use-box-opening.ts";
import { useHasPassed } from "#web/table/use-clock.ts";
import { useTable } from "#web/table/use-table.ts";

// why: the other two open after the prize, and a question that comes with them would take all eyes off the boxes.
const PRIZE_SEEN_MS = 6000;
// why: a winner who walked away must not keep the question from everyone else.
const LONGEST_WAIT_MS = 30_000;
// why: it pushes the boxes down, and a finger on its way to one of them would land on a mark.
const LANDS_MS = 1500;

// why: once a box is pressed the prize comes first, however little of the long wait was left.
export const ratingDueAt = ({ calledAt, openedAt }: Pick<ClosingView, "calledAt" | "openedAt">) => {
  const longest = calledAt + LONGEST_WAIT_MS;
  return openedAt === null || openedAt >= longest ? longest : openedAt + OPENS_MS + PRIZE_SEEN_MS;
};

// what: whether it is time to ask what the game is worth, and whether a press on an answer counts yet.
export const useRatingDue = (closing: ClosingView) => {
  const dueAt = ratingDueAt(closing);
  return { isDue: useHasPassed(dueAt), isStill: useHasPassed(dueAt + LANDS_MS) };
};

// what: brings the question into sight when it comes in above the open box that the page was led to.
export const useGlideTo = () => {
  const { getState } = useTable();
  return useCallback(
    (card: HTMLElement | null) => {
      const stage = getState().view?.stage;
      // why: while the boxes are shut, whoever is to choose one is looking at them.
      if (stage?.kind !== "closing" || stage.box === null) return;
      card?.scrollIntoView({ behavior: "smooth", block: "nearest" });
    },
    [getState]
  );
};
