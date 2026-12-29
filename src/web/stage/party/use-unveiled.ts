import { useEffect, useState } from "react";

import type { GameView, PersonView } from "#game/index.ts";
import { paidIn, unveilMs } from "#web/stage/party/found.ts";

const unveiling = ({ stage }: GameView) => (stage?.kind === "bluff" && stage.step === "shown" ? stage : null);

// why: points that go up while the lies are still coming out would tell everyone what the truth is.
export const useUnveiledPeople = (view: GameView): PersonView[] => {
  const bluff = unveiling(view);
  const question = bluff === null ? null : `${bluff.id} ${bluff.no}`;
  const patience = bluff === null ? 0 : unveilMs(bluff);
  const [seen, setSeen] = useState<string | null>(null);
  useEffect(() => {
    if (question === null) return undefined;
    const timer = window.setTimeout(() => setSeen(question), patience);
    return () => window.clearTimeout(timer);
  }, [question, patience]);
  if (bluff === null || seen === question) return view.people;
  return view.people.map(person => ({ ...person, points: person.points - paidIn(bluff, person.id) }));
};
