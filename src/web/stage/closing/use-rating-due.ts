import { useCallback } from "react";

import type { ClosingView } from "#game/index.ts";
import { OPENS_MS } from "#web/stage/closing/use-box-opening.ts";
import { useHasPassed } from "#web/table/use-clock.ts";
import { useTable } from "#web/table/use-table.ts";

// why: the other two open after the prize, and a question that comes with them would take all eyes off the boxes.
const PRIZE_SEEN_MS = 4500;
// why: a winner who walked away must not keep the question from everyone else.
const LONGEST_WAIT_MS = 30_000;

export const ratingDueAt = ({ calledAt, openedAt }: Pick<ClosingView, "calledAt" | "openedAt">) =>
  Math.min(calledAt + LONGEST_WAIT_MS, openedAt === null ? Infinity : openedAt + OPENS_MS + PRIZE_SEEN_MS);

// what: whether it is time to ask what the game is worth. Marks from earlier in the evening keep the question out.
export const useRatingDue = (closing: ClosingView) => {
  const hasPassed = useHasPassed(ratingDueAt(closing));
  return hasPassed || closing.count > 0;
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
