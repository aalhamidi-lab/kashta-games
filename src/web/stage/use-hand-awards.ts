import { useState } from "react";

import { FULL_POINTS, isScored, type AskView, type GameView, type PersonView } from "#game/index.ts";
import { playCue } from "#web/sound/cues.ts";
import { pointsOf } from "#web/stage/awards.ts";
import { isHuntView } from "#web/stage/hunt/hunt-view.ts";
import { isWithoutFaces } from "#web/stage/plain-faces.ts";
import { playerOf } from "#web/stage/turn/turn-call.ts";
import { useAct, useTable, useView } from "#web/table/use-table.ts";

interface Given {
  ask: string;
  people: string[];
}

// why: what is hit for points, and the globe when it goes around, counts for each player by itself.
const isHeld = (ask: AskView) =>
  (ask.kind === "sure" && ask.step !== "out") || (ask.kind === "mates" && !ask.isRevealed);

// why: whoever it is about knows the answer, and where everyone speaks the phones guess nothing either.
const canBePaid = (ask: AskView | null, { id, hasPhone }: PersonView) =>
  ask?.kind === "mates" ? id !== ask.about && (ask.isAloud || !hasPhone) : !hasPhone;

const askWithAnswer = ({ stage }: GameView) => {
  if (stage?.kind !== "round" || stage.isOver || !isScored(stage.segment)) return null;
  const { ask } = stage;
  // why: whoever has no phone picks a letter through the host, and is paid for it like everyone else.
  if (ask.kind === "dish") return null;
  // why: whoever has no phone finds nothing on a grid of their own, as with everything that is played by hand.
  if (ask.kind === "search") return null;
  // why: a poll has no right answer to pay for. Its points come from the rating.
  if (stage.segment === "poll") return null;
  return isHeld(ask) || isHuntView(ask) || playerOf(ask) !== null ? null : ask;
};

const worthOf = (ask: AskView | null) => (ask !== null && "worth" in ask ? ask.worth : FULL_POINTS);

// why: a finger that lands twice must not give twenty, so each name gives once for each question.
export const useHandAwards = () => {
  const act = useAct();
  const { isSolo } = useTable();
  const view = useView();
  const [given, setGiven] = useState<Given>({ ask: "", people: [] });
  const ask = askWithAnswer(view);
  // why: with one phone nobody knows the answer before it shows, and the globe needs all the room until then.
  const isOffered = view.isHost && ask !== null && (ask.isRevealed || (!isSolo && ask.kind !== "globe"));
  const named = given.ask === ask?.id ? given.people : [];
  const isGiven = (person: string) => named.includes(person) || (ask !== null && pointsOf(ask, person) > 0);
  const pointsFor = (person: string) => (ask === null ? 0 : pointsOf(ask, person)) || worthOf(ask);
  const guests = view.people
    .filter(person => !person.isGone && canBePaid(ask, person))
    .map(({ id, name, face }) => ({ id, name, face, isGiven: isGiven(id), points: pointsFor(id) }));

  const give = (person: string) => {
    playCue(ask !== null && isWithoutFaces(ask) ? "done" : "right");
    setGiven({ ask: ask?.id ?? "", people: [...named, person] });
    void act({ type: "award", person, ask: ask?.id });
  };
  const canTakeBack = ask !== null && view.lastAward?.ask === ask.id;
  const takeBack = () => {
    setGiven({ ask: ask?.id ?? "", people: named.slice(0, -1) });
    void act({ type: "undo" });
  };
  const title = ask?.kind === "mates" ? "مين توقعها صح؟" : null;
  return { guests: isOffered ? guests : [], title, give, takeBack: canTakeBack ? takeBack : null };
};

export type HandAwarding = ReturnType<typeof useHandAwards>;
