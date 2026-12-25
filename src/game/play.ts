import { advance } from "#game/advance.ts";
import {
  arrangeLine,
  guessWord,
  hitTarget,
  pickCountry,
  pickOption,
  raiseHand,
  saySame,
  saySure,
} from "#game/answers.ts";
import { giveMark, openClosing, showMarks } from "#game/closing.ts";
import type { Command, HostCommand, PlayerCommand } from "#game/commands.ts";
import { newGame } from "#game/new-game.ts";
import {
  awardByHand,
  chooseFace,
  clearPoints,
  leave,
  personAt,
  personOn,
  sit,
  undoAward,
  withoutEmptySeats,
} from "#game/people.ts";
import { playersOf } from "#game/players.ts";
import { nextAsk, passTurn, reveal, revealNow, runningRound, startRound, stopRound } from "#game/round.ts";
import { withPatch } from "#game/settings.ts";
import { changeTopic, drawTurn, finishTalking, judge, rate, startTalking } from "#game/talk.ts";
import type { Actor, Context, Game, Outcome, Person, Segment } from "#game/types.ts";

// why: a game that is already in a segment when the owner removes it may finish it, but nobody goes into it again.
const goTo = (game: Game, segment: Segment, context: Context): Outcome => {
  if (context.bank.removed.includes(segment)) return "segmentRemoved";
  const table = withoutEmptySeats(game);
  return segment === "closing" ? openClosing(table, context) : { ...table, segment, stage: null };
};

const moveOn = (game: Game, ask: string, context: Context): Outcome => {
  const round = runningRound(game);
  if (round?.ask.id !== ask) return "movedOn";
  if (round.ask.isRevealed) return nextAsk(game, round, context);
  // why: where only hands go up there is nothing to close, and the next sentence is one press away.
  const isByHands = round.ask.kind === "same" && playersOf(game, round.ask, context).length === 0;
  if (!isByHands || context.now < round.ask.opensAt) return "movedOn";
  const counted = reveal(game, round, context);
  const over = runningRound(counted);
  return over === null ? "movedOn" : nextAsk(counted, over, context);
};

const promote = (game: Game, person: string): Outcome => {
  const device = personAt(game, person)?.device ?? null;
  return device === null ? "unknownPerson" : { ...game, hosts: [...new Set([...game.hosts, device])] };
};

const playStage = (game: Game, command: HostCommand, context: Context): Outcome | null => {
  switch (command.type) {
    case "segment":
      return goTo(game, command.segment, context);
    case "draw":
      return drawTurn(game, command.after, context);
    case "changeTopic":
      return changeTopic(game, command.turn, context);
    case "judge":
      return judge(game, command.turn, command.value);
    case "startRound":
      return startRound(game, context);
    case "reveal":
      return revealNow(game, command.ask, context);
    case "next":
      return moveOn(game, command.ask, context);
    case "raise":
      return raiseHand(game, command, context);
    case "passTurn":
      return passTurn(game, command.ask, context);
    case "stopRound":
      return stopRound(game, command.round);
    case "showMarks":
      return showMarks(game, command.evening);
    default:
      return null;
  }
};

const playTable = (game: Game, command: HostCommand, context: Context): Outcome => {
  switch (command.type) {
    case "settings":
      return { ...game, settings: withPatch(game.settings, command.patch) };
    case "award":
      return awardByHand(game, command.person, command.ask);
    case "undo":
      return undoAward(game);
    case "clearPoints":
      return clearPoints(game);
    case "seat":
      return sit(game, { name: command.name, device: null, isReturning: false }, context);
    case "unseat":
      return leave(game, command.person);
    case "newGame":
      // why: the same group plays again, so questions they already saw stay out.
      return { ...newGame(game.settings, game.hosts), used: game.used };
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
    case "rate":
      return rate(game, command.turn, { rater: person.id, value: command.value });
    case "guess":
      return guessWord(game, { ...command, person: person.id }, command.text, context);
    case "same":
      return saySame(game, { ...command, person: person.id }, command.isMe, context);
    case "arrange":
      return arrangeLine(game, { ...command, person: person.id }, command.order, context);
    default:
      return "movedOn";
  }
};

const playTalk = (game: Game, actor: Actor, command: PlayerCommand, context: Context): Outcome | null => {
  if (command.type !== "begin" && command.type !== "finish") return null;

  const speaker = game.stage?.kind === "turn" ? game.stage.speaker : null;
  const isSpeaker = speaker !== null && personOn(game, actor.device)?.id === speaker;
  if (!actor.isHost && !isSpeaker) return "notYourTurn";
  return command.type === "begin"
    ? startTalking(game, command.turn, context)
    : finishTalking(game, command.turn, context);
};

const playAsPlayer = (game: Game, actor: Actor, command: PlayerCommand, context: Context): Outcome => {
  if (command.type === "join") return sit(game, { ...command, device: actor.device }, context);
  if (command.type === "answer") return pickOption(game, actor, command, context);
  if (command.type === "sure") return saySure(game, actor, command, context);
  if (command.type === "hit") return hitTarget(game, actor, command, context);
  if (command.type === "locate") return pickCountry(game, actor, command, context);
  if (command.type === "review") return giveMark(game, actor, command, context);

  const talk = playTalk(game, actor, command, context);
  if (talk !== null) return talk;

  const person = personOn(game, actor.device);
  if (person === undefined) return "notSeated";
  return command.type === "takeOver" ? takeOver(game, actor, context) : playSeat(game, person, command, context);
};

const PLAYER_COMMANDS: ReadonlySet<string> = new Set<PlayerCommand["type"]>([
  "join",
  "leave",
  "face",
  "begin",
  "finish",
  "rate",
  "answer",
  "sure",
  "guess",
  "same",
  "arrange",
  "hit",
  "locate",
  "takeOver",
  "review",
]);

const isPlayerCommand = (command: Command): command is PlayerCommand => PLAYER_COMMANDS.has(command.type);

const playAsHost = (game: Game, actor: Actor, command: HostCommand, context: Context): Outcome =>
  actor.isHost ? (playStage(game, command, context) ?? playTable(game, command, context)) : "notHost";

// what: one move by one phone. The game first catches up with the clock, so nobody plays on an old question.
export const play = (game: Game, actor: Actor, command: Command, context: Context): Outcome => {
  const current = advance(game, context);
  const outcome = isPlayerCommand(command)
    ? playAsPlayer(current, actor, command, context)
    : playAsHost(current, actor, command, context);
  return typeof outcome === "string" ? outcome : advance(outcome, context);
};
