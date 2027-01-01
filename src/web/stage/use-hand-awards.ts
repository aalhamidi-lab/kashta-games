import { useState } from "react";

import { FULL_POINTS, isScored, type AskView, type GameView, type PersonView } from "#game/index.ts";
import { playCue } from "#web/sound/cues.ts";
import { pointsOf } from "#web/stage/awards.ts";
import { isHuntView } from "#web/stage/hunt/hunt-view.ts";
import { isWithoutFaces } from "#web/stage/plain-faces.ts";
import { playerOf } from "#web/stage/turn/turn-call.ts";
import { useAct, useView } from "#web/table/use-table.ts";

interface Given {
  ask: string;
  people: string[];
}

// why: whoever it is about knows the answer.
const canBePaid = (ask: AskView | null, { id }: PersonView) => ask?.kind !== "mates" || id !== ask.about;

const askWithAnswer = ({ stage }: GameView) => {
  if (stage?.kind !== "round" || stage.isOver || !isScored(stage.segment)) return null;
  const { ask } = stage;
  // why: these are played with a finger, also when one phone goes around, and the game itself counts.
  if (ask.kind === "dish" || ask.kind === "search") return null;
  // why: a poll has no right answer to pay for. Its points come from the rating.
  if (stage.segment === "poll") return null;
  return isHuntView(ask) || playerOf(ask) !== null ? null : ask;
};

const worthOf = (ask: AskView | null) => (ask !== null && "worth" in ask ? ask.worth : FULL_POINTS);

// why: a finger that lands twice must not give twenty, so each name gives once for each question.
export const useHandAwards = () => {
  const act = useAct();
  const view = useView();
  const [given, setGiven] = useState<Given>({ ask: "", people: [] });
  const ask = askWithAnswer(view);
  // why: on phones the game knows who was right, and around one phone nobody knows it before the answer shows.
  const isOffered = view.isHost && view.isOnePhone && ask?.isRevealed === true;
  const named = given.ask === ask?.id ? given.people : [];
  const isGiven = (person: string) => named.includes(person) || (ask !== null && pointsOf(ask, person) > 0);
  const pointsFor = (person: string) => (ask === null ? 0 : pointsOf(ask, person)) || worthOf(ask);
  const payable = view.people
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
  return { people: isOffered ? payable : [], title, give, takeBack: canTakeBack ? takeBack : null };
};

export type HandAwarding = ReturnType<typeof useHandAwards>;
