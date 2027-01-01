import { partsOnArrival } from "#game/parts.ts";
import { isPartyOver, isPartyStage } from "#game/party-stage.ts";
import { atTable, withPerson } from "#game/people.ts";
import { isSameText } from "#game/same-text.ts";
import type { Game, Outcome, Person } from "#game/types.ts";

const isBusy = ({ stage }: Game) => {
  if (stage === null) return false;
  if (stage.kind === "round") return !stage.isOver;
  return isPartyStage(stage) ? !isPartyOver(stage) : true;
};

// why: in the meantime others may have taken the name or the seat, and the turns have gone on.
const withNameBack = (game: Game, { id, name, parts }: Person): Game => {
  const people = atTable(game);
  const isTaken = people.length >= game.settings.seats || people.some(one => isSameText(one.name, name));
  if (isTaken) return game;
  return withPerson(game, id, { isGone: false, kept: undefined, parts: partsOnArrival(people, parts) });
};

export const aroundOne = (game: Game): Game => {
  const lent = game.people.map(person => (person.isGone ? person : { ...person, device: null, kept: person.device }));
  const putAway = game.people.filter(({ isGone, kept }) => isGone && kept === null);
  return putAway.reduce(withNameBack, { ...game, people: lent });
};

// why: whoever was only a name comes in by the link, and under the same name they find their points.
const onTheirOwn = (game: Game): Game => {
  const people = game.people.map((person): Person => {
    const { isGone, kept } = person;
    if (isGone) return person;
    const isPhone = typeof kept === "string";
    return isPhone ? { ...person, device: kept, kept: undefined } : { ...person, isGone: true, kept: null };
  });
  return { ...game, people };
};

// why: a host who tries the other way between two segments, and comes back, finds everyone where they were.
export const changeWay = (game: Game, isOnePhone: boolean): Outcome => {
  if (game.isOnePhone === isOnePhone) return game;
  if (isBusy(game)) return "movedOn";
  const idle = { ...game, isOnePhone, stage: null };
  return isOnePhone ? aroundOne(idle) : onTheirOwn(idle);
};
