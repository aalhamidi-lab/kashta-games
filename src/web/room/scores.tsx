import { counted, PLAYERS } from "#web/copy/arabic.ts";
import { PeopleLabel } from "#web/room/people-label.tsx";
import { useCalling } from "#web/stage/closing/ceremony.ts";
import { useUnveiledPeople } from "#web/stage/party/use-unveiled.ts";
import { ScoreLabel } from "#web/stage/results/score-label.tsx";

// what: the players, and their standing once there is one.
export const Scores = () => {
  const people = useUnveiledPeople();
  if (useCalling() !== null) return <p>النقاط تطلع بعد ما ينعرف الفايز</p>;
  if (people.some(({ points, held }) => points > 0 || held > 0)) {
    return <ScoreLabel title="النقاط" subtitle={counted(people.filter(({ isGone }) => !isGone).length, PLAYERS)} />;
  }
  return people.every(({ isGone }) => isGone) ? null : <PeopleLabel />;
};
