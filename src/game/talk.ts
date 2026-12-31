import { drawFresh } from "#game/chance.ts";
import { notePlayed } from "#game/closing.ts";
import { withoutAbsent } from "#game/excused.ts";
import { isLapPart, pay } from "#game/lap.ts";
import { atTable, median, personAt, phonesHere, withoutEmptySeats } from "#game/people.ts";
import { isScored, isTalkDeck, secondsToTalk, SETTLE_MS } from "#game/rules.ts";
import type { Context, Game, Outcome, Person, Pool, TalkDeck, Topic, Turn } from "#game/types.ts";
import { isLastCalled, leftInLap, nextFriend, nextSpeaker, passOver, takeTurn } from "#game/whose-turn.ts";

interface Draw {
  used: Game["used"];
  topic: Topic;
}

const drawFrom = <T extends { id: string; level?: number | null }>(
  { used, settings }: Game,
  { pool, items, topicOf }: { pool: Pool; items: T[]; topicOf: (item: T) => Topic },
  { random }: Context
): Draw | null => {
  const drawn = drawFresh({ items, used: used[pool], level: settings.level, random });
  return drawn === null ? null : { used: { ...used, [pool]: drawn.used }, topic: topicOf(drawn.item) };
};

const talkTopics = ({ settings }: Game, { bank }: Context) => {
  const images = bank.images.map(id => ({ id, topic: { kind: "image", image: id } satisfies Topic }));
  const texts = bank.topics.map(({ id, text, level }) => ({
    id,
    level,
    topic: { kind: "text", text } satisfies Topic,
  }));
  if (settings.topics === "texts" && texts.length > 0) return texts;
  return settings.topics === "images" && images.length > 0 ? images : [...images, ...texts];
};

const textTopic = ({ text }: { text: string }): Topic => ({ kind: "text", text });

interface Wanted {
  deck: TalkDeck;
  speaker: Person;
  // why: a topic that its speaker never got to is still good for the next one.
  passed?: Topic | undefined;
  instead?: Topic;
}

const drawFriend = (game: Game, { speaker, instead }: Wanted, { random }: Context): Draw | null => {
  const friend = nextFriend(game, speaker, random, instead?.kind === "friend" ? instead.person : null);
  return friend === undefined ? null : { used: game.used, topic: { kind: "friend", person: friend.id } };
};

const drawTopic = (game: Game, wanted: Wanted, context: Context): Draw | null => {
  const { bank } = context;
  const { deck, passed } = wanted;
  if (passed !== undefined && passed.kind !== "friend") return { used: game.used, topic: passed };

  const draws = {
    hello: () => drawFrom(game, { pool: "hellos", items: bank.hellos, topicOf: textTopic }, context),
    talk: () =>
      drawFrom(game, { pool: "talk", items: talkTopics(game, context), topicOf: item => item.topic }, context),
    story: () => drawFrom(game, { pool: "stories", items: bank.stories, topicOf: textTopic }, context),
    wisdom: () => drawFrom(game, { pool: "wisdom", items: bank.wisdom, topicOf: textTopic }, context),
    kind: () => drawFriend(game, wanted, context),
  };
  return draws[deck]();
};

const isBusy = ({ stage }: Game) => stage?.kind === "turn" && (stage.phase === "talking" || stage.phase === "rating");

const newTurn = (game: Game, wanted: Omit<Wanted, "instead">, context: Context): Outcome => {
  const { deck, speaker } = wanted;
  const drawn = drawTopic(game, wanted, context);
  if (drawn === null) return "nothingLeft";
  const turn: Turn = {
    kind: "turn",
    id: context.newId(),
    deck,
    speaker: speaker.id,
    topic: drawn.topic,
    isChanged: false,
    phase: "ready",
    endsAt: null,
    ratings: {},
    score: null,
    round: null,
  };
  return { ...game, used: drawn.used, stage: turn };
};

const callSpeaker = (game: Game, deck: TalkDeck, passed: Turn | null, context: Context): Outcome => {
  const table = withoutEmptySeats(game);
  const speaker = nextSpeaker(table, deck, { passed: passed?.speaker ?? null, random: context.random });
  if (speaker === undefined) return "noPlayers";
  if (deck === "kind" && atTable(table).length < 2) return "needsTwoPlayers";
  return newTurn(table, { deck, speaker, passed: passed?.topic }, context);
};

// why: once the last one is passed over the lap is done, and the host opens the next one when everyone is ready.
export const callAfter = (before: Game, turn: Turn, after: Game, context: Context): Outcome => {
  const isDone = isLapPart(turn.deck) && isLastCalled(before, turn) && leftInLap(after, turn.deck) === 0;
  if (isDone || !isTalkDeck(turn.deck)) return { ...after, stage: null };
  return callSpeaker(after, turn.deck, turn, context);
};

export const drawTurn = (game: Game, after: string | null, context: Context): Outcome => {
  const { stage, segment } = game;
  if (!isTalkDeck(segment)) return "noSegment";
  if ((stage?.id ?? null) !== after || isBusy(game)) return "movedOn";
  return stage?.kind === "turn" && stage.phase === "ready"
    ? callAfter(game, stage, passOver(game, stage), context)
    : callSpeaker(withoutAbsent(game, segment, context), segment, null, context);
};

const onStage = ({ stage }: Game, id: string, phase: Turn["phase"]) =>
  stage?.kind === "turn" && stage.id === id && stage.phase === phase ? stage : null;

export const changeTopic = (game: Game, id: string, context: Context): Outcome => {
  const turn = onStage(game, id, "ready");
  const speaker = turn && personAt(game, turn.speaker);
  if (!turn || !speaker || turn.deck === "poll") return "movedOn";
  if (turn.deck === "hello" && turn.isChanged) return "movedOn";

  const drawn = drawTopic(game, { deck: turn.deck, speaker, instead: turn.topic }, context);
  return drawn === null
    ? "nothingLeft"
    : { ...game, used: drawn.used, stage: { ...turn, topic: drawn.topic, isChanged: true } };
};

export const startTalking = (game: Game, id: string, context: Context): Outcome => {
  const turn = onStage(game, id, "ready");
  if (turn === null) return "movedOn";
  const endsAt = context.now + secondsToTalk(turn.deck, game.settings) * 1000;
  return { ...takeTurn(notePlayed(game, turn.deck, context), turn), stage: { ...turn, phase: "talking", endsAt } };
};

export const ratersOf = (game: Game, turn: Turn, context: Context) =>
  phonesHere(game, context).filter(({ id }) => id !== turn.speaker);

const closeTalk = (game: Game, turn: Turn, context: Context): Game => {
  if (!isScored(turn.deck)) return { ...game, stage: { ...turn, phase: "done", endsAt: null } };

  // why: with no phones to rate from, the table agrees out loud and the host enters it, so no clock runs.
  const hasRaters = ratersOf(game, turn, context).length > 0;
  const endsAt = hasRaters ? context.now + game.settings.rateSeconds * 1000 : null;
  return { ...game, stage: { ...turn, phase: "rating", endsAt } };
};

export const finishTalking = (game: Game, id: string, context: Context): Outcome => {
  const turn = onStage(game, id, "talking");
  return turn === null ? "movedOn" : closeTalk(game, turn, context);
};

export const rate = (game: Game, id: string, { rater, value }: { rater: string; value: number }): Outcome => {
  const turn = onStage(game, id, "rating");
  if (turn === null) return "late";
  if (turn.speaker === rater) return "notYourTurn";
  return { ...game, stage: { ...turn, ratings: { ...turn.ratings, [rater]: value } } };
};

const closeRating = (game: Game, turn: Turn, agreed: number | null): Game => {
  const values = Object.values(turn.ratings);
  // why: one person who rates far below the others, to win, must not pull the points of whoever spoke down.
  const score = values.length > 0 ? median(values) : agreed;
  const done: Turn = { ...turn, phase: "done", endsAt: null, score };
  const closed = { ...game, stage: done };
  return score === null ? closed : pay(closed, turn.deck, [{ person: turn.speaker, points: score }]);
};

// why: a rating that is closed before most have given theirs would take the turn of whoever spoke.
export const mayCloseRating = (game: Game, turn: Turn, context: Context) => {
  const raters = ratersOf(game, turn, context);
  return turn.endsAt === null || raters.filter(({ id }) => id in turn.ratings).length * 2 > raters.length;
};

export const judge = (game: Game, id: string, agreed: number | null, context: Context): Outcome => {
  const turn = onStage(game, id, "rating");
  if (turn === null) return "movedOn";
  return mayCloseRating(game, turn, context) ? closeRating(game, turn, agreed) : "stillChoosing";
};

export const stepTurn = (game: Game, turn: Turn, context: Context): Game => {
  const { now } = context;
  if (turn.phase === "talking") return now >= (turn.endsAt ?? now) ? closeTalk(game, turn, context) : game;
  if (turn.phase !== "rating") return game;

  const raters = ratersOf(game, turn, context);
  const isEveryoneIn = raters.length > 0 && raters.every(({ id }) => id in turn.ratings);
  const isTimeUp = turn.endsAt !== null && now >= turn.endsAt + SETTLE_MS;
  return isEveryoneIn || isTimeUp ? closeRating(game, turn, null) : game;
};

export const turnWake = ({ phase, endsAt }: Turn) => {
  if (endsAt === null) return null;
  return phase === "rating" ? endsAt + SETTLE_MS : endsAt;
};
