import { useEffect, useState } from "react";

import type { GameView, PersonView } from "#game/index.ts";
import { pointsOf } from "#web/stage/awards.ts";
import { paidIn, unveilMs } from "#web/stage/party/found.ts";
import { reckonedAt } from "#web/stage/sure/reckoning.ts";

interface Unveiling {
  of: string;
  ms: number;
  paid: (person: string) => number;
}

const unveiling = ({ stage }: GameView): Unveiling | null => {
  if (stage?.kind === "bluff" && stage.step === "shown") {
    return { of: `${stage.id} ${stage.no}`, ms: unveilMs(stage), paid: person => paidIn(stage, person) };
  }
  if (stage?.kind !== "round" || stage.isOver) return null;
  const { ask } = stage;
  if (ask.kind !== "sure" || !ask.isRevealed || ask.player !== null) return null;
  return { of: ask.id, ms: reckonedAt(ask.awards.length), paid: person => pointsOf(ask, person) };
};

// why: points that change while the results are still coming out one by one would tell them all at once.
export const useUnveiledPeople = (view: GameView): PersonView[] => {
  const hidden = unveiling(view);
  const question = hidden?.of ?? null;
  const patience = hidden?.ms ?? 0;
  const [seen, setSeen] = useState<string | null>(null);
  useEffect(() => {
    if (question === null) return undefined;
    const timer = window.setTimeout(() => setSeen(question), patience);
    return () => window.clearTimeout(timer);
  }, [question, patience]);
  if (hidden === null || seen === question) return view.people;
  return view.people.map(person => ({ ...person, points: person.points - hidden.paid(person.id) }));
};
