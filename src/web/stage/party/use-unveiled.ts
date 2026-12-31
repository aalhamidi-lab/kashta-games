import { useEffect, useSyncExternalStore } from "react";

import type { GameView, PersonView } from "#game/index.ts";
import { pointsOf } from "#web/stage/awards.ts";
import { paidIn, unveilMs } from "#web/stage/party/found.ts";
import { laughMs, laughsPaid } from "#web/stage/party/laughs.ts";
import { STAMP_MS, talePaid } from "#web/stage/party/tale-words.ts";
import { reckonedAt } from "#web/stage/sure/reckoning.ts";
import { Store } from "#web/table/store.ts";
import { useView } from "#web/table/use-table.ts";

interface Unveiling {
  of: string;
  ms: number;
  paid: (person: string) => number;
}

const partyUnveiling = ({ stage }: GameView): Unveiling | null => {
  if (stage?.kind !== "bluff" && stage?.kind !== "funny" && stage?.kind !== "tale") return null;
  if (stage.step !== "shown") return null;
  const of = `${stage.id} ${stage.no}`;
  if (stage.kind === "funny") return { of, ms: laughMs(stage), paid: person => laughsPaid(stage, person) };
  if (stage.kind === "tale") return { of, ms: STAMP_MS, paid: person => talePaid(stage, person) };
  return { of, ms: unveilMs(stage), paid: person => paidIn(stage, person) };
};

const unveiling = (view: GameView): Unveiling | null => {
  const { stage } = view;
  if (stage?.kind !== "round") return partyUnveiling(view);
  if (stage.isOver) return null;
  const { ask } = stage;
  if (ask.kind !== "sure" || !ask.isRevealed || ask.player !== null) return null;
  return { of: ask.id, ms: reckonedAt(ask.awards.length), paid: person => pointsOf(ask, person) };
};

// what: the last results that have come out in full on this screen.
const told = new Store<string | null>(null);

// why: it runs once for the whole screen, so a list of points that opens later is not kept waiting again.
export const useUnveiling = () => {
  const hidden = unveiling(useView());
  const question = hidden?.of ?? null;
  const patience = hidden?.ms ?? 0;
  useEffect(() => {
    if (question === null) return undefined;
    const timer = window.setTimeout(() => told.set(question), patience);
    return () => window.clearTimeout(timer);
  }, [question, patience]);
};

// why: points that change while the results are still coming out one by one would tell them all at once.
export const useUnveiledPeople = (): PersonView[] => {
  const view = useView();
  const seen = useSyncExternalStore(told.subscribe, told.get);
  const hidden = unveiling(view);
  if (hidden === null || seen === hidden.of) return view.people;
  // why: in a lap that is not over, what was just earned is not among the points that count.
  const isHeld = view.laps.some(({ segment }) => segment === view.segment);
  const before = (person: PersonView) => {
    const paid = hidden.paid(person.id);
    return isHeld ? { ...person, held: person.held - paid } : { ...person, points: person.points - paid };
  };
  return view.people.map(before);
};
