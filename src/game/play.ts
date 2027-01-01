import { advance } from "#game/advance.ts";
import {
  arrangeLine,
  guessWord,
  hitTarget,
  pickCountry,
  traceWord,
  pickOption,
  recallSights,
  raiseHand,
  saySame,
  saySure,
  tellTruth,
} from "#game/answers.ts";
import { giveMark, openClosing, showMarks } from "#game/closing.ts";
import { isPartyCommand, isPlayerCommand } from "#game/command-kinds.ts";
import type { Command, HostCommand, PlayerCommand } from "#game/commands.ts";
import { pickLetter } from "#game/cooking.ts";
import { giveByHand, noteDeeds, takeBack } from "#game/deeds.ts";
import { excuse } from "#game/excused.ts";
import { leaveStage } from "#game/leave-stage.ts";
import { newGame } from "#game/new-game.ts";
import { isPartyOver, isPartyStage, startParty, stopParty } from "#game/party-stage.ts";
import { playParty } from "#game/party.ts";
import {
  chooseFace,
  clearPoints,
  dismiss,
  leave,
  letBack,
  personAt,
  personOn,
  rename,
  sit,
  withoutEmptySeats,
  withPerson,
} from "#game/people.ts";
import { withStep } from "#game/plan.ts";
import { playersOf } from "#game/players.ts";
import { openBox, withPrizesIn } from "#game/prize.ts";
import { nextAsk, passTurn, reveal, revealNow, runningRound, startRound, stopRound } from "#game/round.ts";
import { isPartyKind, isTalkDeck } from "#game/rules.ts";
import { withPatch } from "#game/settings.ts";
import { decline, miss } from "#game/skip.ts";
import { changeTopic, drawTurn, finishTalking, judge, rate, startTalking } from "#game/talk.ts";
import { openTitles, showTitles } from "#game/titles.ts";
import type { Actor, Context, Game, Outcome, Person, Segment } from "#game/types.ts";
import { changeWay } from "#game/way.ts";
import { afterAsk, afterWhy, passWhy } from "#game/why.ts";

// why: whoever was put off in one segment may be back for the next.
const withNobodyPutOff = (game: Game): Game =>
  game.people.reduce((now, { id, isPassed }) => (isPassed ? withPerson(now, id, { isPassed: false }) : now), game);

// why: a game that is already in a segment when the owner removes it may finish it, but nobody goes into it again.
const goTo = (game: Game, segment: Segment, context: Context): Outcome => {
  if (context.bank.removed.includes(segment)) return "segmentRemoved";
  const table = withNobodyPutOff(withStep(withoutEmptySeats(leaveStage(game)), segment));
  return segment === "closing" ? openClosing(table, context) : { ...table, segment, stage: null };
};

const moveOn = (game: Game, ask: string, context: Context): Outcome => {
  if (game.stage?.kind === "turn") return afterWhy(game, game.stage, ask, context);
  const round = runningRound(game);
  if (round?.ask.id !== ask) return "movedOn";
  if (round.ask.isRevealed) return afterAsk(game, round, context);
  // why: where only hands go up there is nothing to close, and the next sentence is one press away.
  const isByHands = round.ask.kind === "same" && playersOf(game, round.ask, context).length === 0;
  if (!isByHands || context.now < round.ask.opensAt) return "movedOn";
  const counted = reveal(game, round, context);
  const over = runningRound(counted);
  return over === null ? "movedOn" : nextAsk(counted, over, context);
};

const callNext = (game: Game, after: string | null, context: Context): Outcome => {
  const { stage } = game;
  if (stage?.kind !== "turn" || stage.round === null) return drawTurn(game, after, context);
  return stage.id === after ? passWhy(game, stage, context) : "movedOn";
};

const promote = (game: Game, person: string): Outcome => {
  const device = personAt(game, person)?.device ?? null;
  return device === null ? "unknownPerson" : { ...game, hosts: [...new Set([...game.hosts, device])] };
};

const start = (game: Game, context: Context): Outcome => {
  const { stage, segment } = game;
  if (segment === "titles") return stage === null ? openTitles(game, context) : "movedOn";
  if (!isPartyKind(segment)) return startRound(game, context);
  const isOver = stage === null || (isPartyStage(stage) && isPartyOver(stage));
  return isOver ? startParty(game, segment, context) : "movedOn";
};

// why: whoever is still to have their turn in a lap that was cut gets it with one press of the host.
const resume = (game: Game, segment: Segment, context: Context): Outcome => {
  const there = goTo(game, segment, context);
  if (typeof there === "string") return there;
  const begun = isTalkDeck(segment) ? drawTurn(there, null, context) : start(there, context);
  return typeof begun === "string" ? there : begun;
};

const stop = (game: Game, id: string): Outcome => {
  const { stage } = game;
  if (!isPartyStage(stage)) return stopRound(game, id);
  return stage.id === id ? stopParty(game, stage) : "movedOn";
};

const playStage = (game: Game, command: HostCommand, context: Context): Outcome | null => {
  switch (command.type) {
    case "segment":
      return goTo(game, command.segment, context);
    case "resume":
      return resume(game, command.segment, context);
    case "miss":
      return miss(game, command, context);
    case "excuse":
      return excuse(game, command.segment, command.person, context);
    case "draw":
      return callNext(game, command.after, context);
    case "judge":
      return judge(game, command.turn, command.value, context);
    case "startRound":
      return start(game, context);
    case "reveal":
      return revealNow(game, command.ask, context);
    case "next":
      return moveOn(game, command.ask, context);
    case "raise":
      return raiseHand(game, command, context);
    case "passTurn":
      return passTurn(game, command.ask, context);
    case "stopRound":
      return stop(game, command.round);
    case "showTitles":
      return showTitles(game, command.titles);
    case "showMarks":
      return showMarks(game, command.evening);
    default:
      return null;
  }
};

const playTable = (game: Game, command: HostCommand, context: Context): Outcome => {
  switch (command.type) {
    case "settings":
      return withPrizesIn({ ...game, settings: withPatch(game.settings, command.patch) }, command.patch, context);
    case "plan":
      return { ...game, plan: { done: command.rest.length === 0 ? [] : game.plan.done, rest: command.rest } };
    case "award":
      return giveByHand(game, command.person, command.ask, context.now);
    case "undo":
      return takeBack(game, context.now);
    case "clearPoints":
      return clearPoints(game);
    case "way":
      return changeWay(game, command.isOnePhone);
    case "seat":
      return sit(game, { name: command.name, device: null, isReturning: false }, context);
    case "rename":
      return rename(game, command.person, command.name);
    case "unseat":
      return dismiss(game, command.person);
    case "letBack":
      return letBack(game, command.person);
    case "newGame":
      // why: the same group plays again, so questions they already saw stay out.
      return { ...newGame(game.settings, game.hosts, game.isOnePhone), used: game.used, dismissed: game.dismissed };
    case "promote":
      return promote(game, command.person);
    default:
      return "movedOn";
  }
};

const takeOver = (game: Game, { device }: Actor, { isHostAway }: Context): Outcome =>
  isHostAway ? { ...game, hosts: [device, ...game.hosts] } : "hostIsHere";

const playSeat = (game: Game, person: Person, command: PlayerCommand, context: Context): Outcome => {
  switch (command.type) {
    case "leave":
      return leave(game, person.id);
    case "face":
      return chooseFace(game, person.id, command.face);
    case "name":
      return rename(game, person.id, command.name);
    case "rate":
      return rate(game, command.turn, { rater: person.id, value: command.value });
    case "guess":
      return guessWord(game, { ...command, person: person.id }, command.text, context);
    case "same":
      return saySame(game, { ...command, person: person.id }, command.isMe, context);
    case "arrange":
      return arrangeLine(game, { ...command, person: person.id }, command.order, context);
    case "recall":
      return recallSights(game, { ...command, person: person.id }, command.options, context);
    default:
      return "movedOn";
  }
};

const playTalk = (game: Game, actor: Actor, command: PlayerCommand, context: Context): Outcome => {
  const turn = game.stage?.kind === "turn" ? game.stage : null;
  const isSpeaker = turn !== null && personOn(game, actor.device)?.id === turn.speaker;
  if (!actor.isHost && !isSpeaker) return "notYourTurn";

  switch (command.type) {
    case "begin":
      return startTalking(game, command.turn, context);
    case "finish":
      return finishTalking(game, command.turn, context);
    case "changeTopic":
      // why: a card about yourself is yours to change, and in the other decks the host decides.
      return actor.isHost || turn?.deck === "hello" ? changeTopic(game, command.turn, context) : "notHost";
    default:
      return "movedOn";
  }
};

const playFromSeat = (game: Game, actor: Actor, command: PlayerCommand, context: Context): Outcome => {
  const person = personOn(game, actor.device);
  // why: around one phone nobody else has a seat, and the game must not end because that phone did.
  if (command.type === "takeOver" && (person !== undefined || game.isOnePhone)) return takeOver(game, actor, context);
  return person === undefined ? "notSeated" : playSeat(game, person, command, context);
};

const playAsPlayer = (game: Game, actor: Actor, command: PlayerCommand, context: Context): Outcome => {
  switch (command.type) {
    case "join":
      return sit(game, { ...command, device: actor.device }, context);
    case "answer":
      return pickOption(game, actor, command, context);
    case "tell":
      return tellTruth(game, actor, command, context);
    case "sure":
      return saySure(game, actor, command, context);
    case "hit":
      return hitTarget(game, actor, command, context);
    case "locate":
      return pickCountry(game, actor, command, context);
    case "trace":
      return traceWord(game, actor, command, context);
    case "letter":
      return pickLetter(game, actor, command, context);
    case "review":
      return giveMark(game, actor, command, context);
    case "openBox":
      return openBox(game, actor, command, context);
    case "decline":
      return decline(game, actor, command, context);
    case "changeTopic":
    case "begin":
    case "finish":
      return playTalk(game, actor, command, context);
    default:
      return playFromSeat(game, actor, command, context);
  }
};

const playAsHost = (game: Game, actor: Actor, command: HostCommand, context: Context): Outcome =>
  actor.isHost ? (playStage(game, command, context) ?? playTable(game, command, context)) : "notHost";

const playAny = (game: Game, actor: Actor, command: Command, context: Context): Outcome => {
  if (isPartyCommand(command)) return playParty(game, actor, command, context);
  return isPlayerCommand(command)
    ? playAsPlayer(game, actor, command, context)
    : playAsHost(game, actor, command, context);
};

// what: one move by one phone. The game first catches up with the clock, so nobody plays on an old question.
export const play = (game: Game, actor: Actor, command: Command, context: Context): Outcome => {
  const current = advance(game, context);
  const outcome = playAny(current, actor, command, context);
  return typeof outcome === "string" ? outcome : advance(noteDeeds(current, outcome, context.now), context);
};
