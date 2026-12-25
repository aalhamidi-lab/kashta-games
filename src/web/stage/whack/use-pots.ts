import { POTS, type WhackView } from "#game/index.ts";
import { useCountPassed } from "#web/table/use-clock.ts";

// why: the page looks at the clock ten times a second, and a face is quicker than that. It gets ready ahead of its moment.
const AHEAD_MS = 250;

const POT_NUMBERS = Array.from({ length: POTS }, (_, pot) => pot);

// what: every pot with whoever is up in it at this moment.
export const usePots = ({ targets, heads, opensAt, lasts }: WhackView) => {
  const risen = useCountPassed(targets.map(({ after }) => opensAt + after - AHEAD_MS));
  const gone = useCountPassed(targets.map(({ after }) => opensAt + after + lasts));
  const up = targets.flatMap(({ pot, head, after }, place) => {
    const who = heads[head];
    return place < gone || place >= risen || who === undefined
      ? []
      : [{ pot, place, who, launchedAt: opensAt + after }];
  });
  return POT_NUMBERS.map(pot => ({ pot, popup: up.find(one => one.pot === pot) ?? null }));
};
