import type { PartyCommand } from "#game/commands.ts";
import { askMore, closeCard, guessTopic, nextPair, openCard, pushOutsider, vote } from "#game/outsider.ts";
import type { Outsider, Taboo } from "#game/party-types.ts";
import { personAt, personOn, phonesHere } from "#game/people.ts";
import { banWord, closeWord, describe, passSpeaker, pushTaboo, takeCard } from "#game/taboo.ts";
import type { Actor, Context, Game, Outcome } from "#game/types.ts";

// what: whether this phone plays for that person: it is their own, or a host's while theirs is not here.
export const playsFor = (game: Game, { device, isHost }: Actor, person: string, context: Context) => {
  if (personOn(game, device)?.id === person) return true;
  return isHost && !phonesHere(game, context).some(({ id }) => id === person);
};

// why: a host may be guessing, so when a describer's phone is lost, theirs shows nothing before it is handed over.
export const describesOn = (game: Game, stage: Taboo, actor: Actor, context: Context) => {
  if (!playsFor(game, actor, stage.speaker, context)) return false;
  const me = personOn(game, actor.device)?.id;
  return stage.step === "ready" || me === stage.speaker || me === stage.judge || stage.holder === actor.device;
};

// why: with no phone of their own, the judge sits beside whoever describes and reads the card there.
export const judgesFor = (game: Game, stage: Taboo, actor: Actor, context: Context) =>
  personOn(game, actor.device)?.id === stage.judge ||
  (describesOn(game, stage, actor, context) && !phonesHere(game, context).some(({ id }) => id === stage.judge));

export const mustHandOver = (game: Game, stage: Taboo, actor: Actor, context: Context) => {
  const isHeld = stage.holder !== null && context.present.has(stage.holder);
  if (stage.step !== "talking" || isHeld) return false;
  return playsFor(game, actor, stage.speaker, context) && !describesOn(game, stage, actor, context);
};

interface Move {
  actor: Actor;
  command: PartyCommand;
}

const allowed = (isAllowed: boolean, move: () => Outcome): Outcome => (isAllowed ? move() : "notYourTurn");
const byHost = ({ actor }: Move, move: () => Outcome): Outcome => (actor.isHost ? move() : "notHost");
const onTime = (isOnTime: boolean, move: () => Outcome): Outcome => (isOnTime ? move() : "movedOn");

const playOutsider = (game: Game, stage: Outsider, move: Move, context: Context): Outcome => {
  const { actor, command } = move;
  const isFor = (person: string | undefined) => person !== undefined && playsFor(game, actor, person, context);
  const pair = stage.pairs[stage.pair];
  switch (command.type) {
    case "openCard":
      return allowed(isFor(command.person), () => openCard(game, stage, command.person, actor.device));
    case "closeCard":
      return allowed(isFor(command.person), () => closeCard(game, stage, command.person));
    case "nextPair":
      return allowed(actor.isHost || isFor(pair?.from) || isFor(pair?.to), () => nextPair(game, stage, command.pair));
    case "vote":
      return allowed(isFor(command.person), () => vote(game, stage, command.person, command.suspect));
    case "guessTopic":
      return allowed(isFor(stage.outsider), () => guessTopic(game, stage, command.option));
    case "askMore":
      return byHost(move, () => askMore(game, stage, context));
    case "push":
      return byHost(move, () => onTime(command.step === stage.step, () => pushOutsider(game, stage, context)));
    default:
      return "movedOn";
  }
};

const playTaboo = (game: Game, stage: Taboo, move: Move, context: Context): Outcome => {
  const { actor, command } = move;
  const { speaker, judge, no, step } = stage;
  const plays = playsFor(game, actor, speaker, context);
  const isSpeaker = describesOn(game, stage, actor, context);
  switch (command.type) {
    case "describe": {
      const holder = plays && personOn(game, actor.device)?.id !== speaker ? actor.device : null;
      return allowed(plays || actor.isHost, () =>
        onTime(command.no === no, () => describe(game, stage, holder, context))
      );
    }
    case "takeCard":
      return allowed(plays, () => onTime(command.no === no, () => takeCard(game, stage, actor.device)));
    case "gotWord": {
      const { person: by } = command;
      const canGuess = by !== speaker && by !== judge && personAt(game, by) !== undefined;
      return allowed(isSpeaker, () =>
        onTime(canGuess, () => closeWord(game, stage, { ...command, result: "got", by }, context))
      );
    }
    case "passWord":
      return allowed(isSpeaker, () => closeWord(game, stage, { ...command, result: "passed", by: null }, context));
    case "banWord":
      return allowed(judgesFor(game, stage, actor, context), () => banWord(game, stage, command, context));
    case "passSpeaker":
      return byHost(move, () => onTime(command.no === no, () => passSpeaker(game, stage, context)));
    case "push":
      return byHost(move, () => onTime(command.step === `${step}${no}`, () => pushTaboo(game, stage, context)));
    default:
      return "movedOn";
  }
};

export const playParty = (game: Game, actor: Actor, command: PartyCommand, context: Context): Outcome => {
  const { stage } = game;
  if (stage?.id !== command.game) return "movedOn";
  if (stage.kind === "outsider") return playOutsider(game, stage, { actor, command }, context);
  return stage.kind === "taboo" ? playTaboo(game, stage, { actor, command }, context) : "movedOn";
};
