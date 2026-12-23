import { counted, PLAYERS } from "#web/copy/arabic.ts";
import { PeopleLabel } from "#web/room/people-label.tsx";
import { ScoreLabel } from "#web/stage/results/score-label.tsx";
import { useView } from "#web/table/use-table.ts";

// what: the players, and their standing once there is one.
export const Scores = () => {
  const { people } = useView();
  if (people.some(({ points }) => points > 0)) {
    return <ScoreLabel title="النقاط" subtitle={counted(people.filter(({ isGone }) => !isGone).length, PLAYERS)} />;
  }
  return people.every(({ isGone }) => isGone) ? null : <PeopleLabel />;
};
