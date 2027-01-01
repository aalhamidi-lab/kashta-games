import { dropAnswer, leanAnswer, pickAnswer, pushBluff, swapBluff, writeLie } from "#game/bluff.ts";
import { answerBomb, passBomb, pushBomb } from "#game/bomb.ts";
import type { PartyCommand } from "#game/commands.ts";
import { playDial, playSketch } from "#game/craft-moves.ts";
import { dropEnding, leanFunniest, pickFunniest, pushFunny, swapFunny, writeEnding } from "#game/funny.ts";
import { askMore, closeCard, guessTopic, leanVote, nextPair, openCard, pushOutsider, vote } from "#game/outsider.ts";
import { allowed, byHost, onTime, playsFor, type Move } from "#game/party-rights.ts";
import { isPartyStage } from "#game/party-stage.ts";
import type { Bluff, Bomb, Funny, Outsider, Taboo, Tale } from "#game/party-types.ts";
import { personAt, personOn, phonesHere } from "#game/people.ts";
import { banWord, closeWord, describe, passSpeaker, pushTaboo, takeCard } from "#game/taboo.ts";
import { changeTale, chooseTale, endTale, judgeTale, passTeller, pushTale } from "#game/tale.ts";
import type { Actor, Context, Game, Outcome } from "#game/types.ts";
import { playsIn } from "#game/writers.ts";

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
    case "lean":
      return allowed(isFor(command.person), () => leanVote(game, stage, command.person, command.choice));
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

const playBomb = (game: Game, stage: Bomb, move: Move, context: Context): Outcome => {
  const { actor, command } = move;
  switch (command.type) {
    case "answerBomb":
      return allowed(playsFor(game, actor, stage.holder, context), () => answerBomb(game, stage, command, context));
    case "passBomb":
      return byHost(move, () =>
        // why: a host who holds it has to get rid of it like everyone else.
        personOn(game, actor.device)?.id === stage.holder ? "movedOn" : passBomb(game, stage, command.turn, context)
      );
    case "push":
      return byHost(move, () =>
        onTime(command.step === `${stage.step}${stage.no}`, () => pushBomb(game, stage, context))
      );
    default:
      return "movedOn";
  }
};

// why: whoever plays has not seen the answers yet, and must not touch them.
const byReader = (game: Game, { order }: { order: string[] }, move: Move, play: () => Outcome): Outcome =>
  byHost(move, () => allowed(!playsIn(game, order, move.actor.device), play));

const playBluff = (game: Game, stage: Bluff, move: Move, context: Context): Outcome => {
  const { actor, command } = move;
  switch (command.type) {
    case "writeLie":
      return allowed(playsFor(game, actor, command.person, context), () =>
        onTime(command.no === stage.no, () => writeLie(game, stage, command.person, command.text))
      );
    case "pickAnswer":
      return allowed(playsFor(game, actor, command.person, context), () =>
        pickAnswer(game, stage, command.person, command.answer)
      );
    case "lean":
      return allowed(playsFor(game, actor, command.person, context), () =>
        leanAnswer(game, stage, command.person, command.choice)
      );
    case "dropAnswer":
      return byReader(game, stage, move, () => dropAnswer(game, stage, command.answer));
    case "swap":
      return byHost(move, () => swapBluff(game, stage, command.no, context));
    case "push":
      return byHost(move, () =>
        onTime(command.step === `${stage.step}${stage.no}`, () => pushBluff(game, stage, context))
      );
    default:
      return "movedOn";
  }
};

const playFunny = (game: Game, stage: Funny, move: Move, context: Context): Outcome => {
  const { actor, command } = move;
  switch (command.type) {
    case "writeEnding":
      return allowed(playsFor(game, actor, command.person, context), () =>
        onTime(command.no === stage.no, () => writeEnding(game, stage, command.person, command.text))
      );
    case "pickAnswer":
      return allowed(playsFor(game, actor, command.person, context), () =>
        pickFunniest(game, stage, command.person, command.answer)
      );
    case "lean":
      return allowed(playsFor(game, actor, command.person, context), () =>
        leanFunniest(game, stage, command.person, command.choice)
      );
    case "dropAnswer":
      return byReader(game, stage, move, () => dropEnding(game, stage, command.answer));
    case "swap":
      return byHost(move, () => swapFunny(game, stage, command.no, context));
    case "push":
      return byHost(move, () =>
        onTime(command.step === `${stage.step}${stage.no}`, () => pushFunny(game, stage, context))
      );
    default:
      return "movedOn";
  }
};

const playTale = (game: Game, stage: Tale, move: Move, context: Context): Outcome => {
  const { actor, command } = move;
  const { step, no, teller } = stage;
  // why: the turn may have gone to somebody else while the press was on its way.
  const byTeller = (at: number, play: () => Outcome) =>
    allowed(playsFor(game, actor, teller, context), () => onTime(at === no, play));
  switch (command.type) {
    case "chooseTale":
      return byTeller(command.no, () => chooseTale(game, stage, command.isTrue, context));
    case "changeTale":
      return byTeller(command.no, () => changeTale(game, stage, context));
    case "endTale":
      return byTeller(command.no, () => endTale(game, stage, context));
    case "judgeTale":
      return allowed(playsFor(game, actor, command.person, context), () =>
        onTime(command.no === no, () => judgeTale(game, stage, command.person, command.isTrue))
      );
    case "passSpeaker":
      return byHost(move, () => onTime(command.no === no, () => passTeller(game, stage, context)));
    case "push":
      return byHost(move, () => onTime(command.step === `${step}${no}`, () => pushTale(game, stage, context)));
    default:
      return "movedOn";
  }
};

export const playParty = (game: Game, actor: Actor, command: PartyCommand, context: Context): Outcome => {
  const { stage } = game;
  if (!isPartyStage(stage) || stage.id !== command.game) return "movedOn";
  const move = { actor, command };
  switch (stage.kind) {
    case "outsider":
      return playOutsider(game, stage, move, context);
    case "taboo":
      return playTaboo(game, stage, move, context);
    case "bomb":
      return playBomb(game, stage, move, context);
    case "bluff":
      return playBluff(game, stage, move, context);
    case "funny":
      return playFunny(game, stage, move, context);
    case "tale":
      return playTale(game, stage, move, context);
    case "sketch":
      return playSketch(game, stage, move, context);
    case "dial":
      return playDial(game, stage, move, context);
  }
};
